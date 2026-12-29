"""Reduce the OpenGame hero GLBs with Blender 4.5 --background --factory-startup.

From the project root run blender -b -t 2 --factory-startup --python-exit-code 1
--python work/prepare-paladin.py -- frost assassin. With no IDs, process paladin
using the original budgets. Use -t 4 for its original Blender collapse order.
Each output is written beside its source.glb under the ignored .omx directory.
"""
import json
import math
import struct
import sys
import time
from pathlib import Path

import bpy
import bmesh


ROOT = Path(__file__).resolve().parents[1] / ".omx"
SOURCE = struct.Struct("<6f2H4B4H")
VERTEX = struct.Struct("<8f8B")


def read_mesh(folder):
    # Read only the game's single uncompressed primitive. Keeping glTF coordinates
    # avoids any axis conversion or bone renaming during Blender import/export.
    data = (folder / "source.glb").read_bytes()
    magic, version, size, length, kind = struct.unpack_from("<4sIII4s", data)
    assert (magic, version, size, kind) == (b"glTF", 2, len(data), b"JSON")
    doc = json.loads(data[20:20 + length])
    binary = memoryview(data)[28 + length:]
    primitive, = doc["meshes"][0]["primitives"]
    attributes = primitive["attributes"]
    views = doc["bufferViews"]
    accessors = doc["accessors"]
    position = accessors[attributes["POSITION"]]
    view = views[position["bufferView"]]
    assert view["byteStride"] == SOURCE.size
    for key, offset, component in [
        ("POSITION", 0, 5126), ("NORMAL", 12, 5126), ("TEXCOORD_0", 24, 5123),
        ("JOINTS_0", 28, 5121), ("WEIGHTS_0", 32, 5123)
    ]:
        a = accessors[attributes[key]]
        assert a["bufferView"] == position["bufferView"]
        assert a.get("byteOffset", 0) == offset and a["componentType"] == component
    joints = len(doc["skins"][0]["joints"])
    indices = accessors[primitive["indices"]]
    assert indices["componentType"] == 5125 and indices["count"] % 3 == 0
    start = views[indices["bufferView"]]["byteOffset"] + indices.get("byteOffset", 0)
    faces = struct.iter_unpack("<3I", binary[start:start + indices["count"] * 4])
    start = view["byteOffset"]
    vertices = SOURCE.iter_unpack(binary[start:start + position["count"] * SOURCE.size])
    return vertices, faces, joints


def build_object(folder):
    source, triangles, joint_count = read_mesh(folder)
    # Weld the geometric surface for collapse while retaining per-corner UV seams.
    lookup, remap, uv, skin = {}, [], [], []
    for v in source:
        pos = v[:3]
        assert all(map(math.isfinite, v[:6]))
        assert max(v[8:12]) < joint_count and sum(v[12:]) == 65535
        if pos not in lookup:
            lookup[pos] = len(lookup)
            skin.append([(i, w / 65535) for i, w in zip(v[8:12], v[12:]) if w])
        remap.append(lookup[pos])
        uv.append((v[6] / 65535, v[7] / 65535))
    faces, corners = [], []
    for a, b, c in triangles:
        face = remap[a], remap[b], remap[c]
        if len(set(face)) < 3:
            continue
        faces.append(face)
        corners.extend((*uv[a], *uv[b], *uv[c]))
    mesh = bpy.data.meshes.new(folder.name)
    mesh.from_pydata(list(lookup), [], faces, shade_flat=False)
    mesh.uv_layers.new().uv.foreach_set("vector", corners)
    mesh.validate()
    mesh.update()
    obj = bpy.data.objects.new(folder.name, mesh)
    bpy.context.collection.objects.link(obj)
    groups = [obj.vertex_groups.new(name=str(i)) for i in range(joint_count)]
    for index, influences in enumerate(skin):
        for joint, value in influences:
            groups[joint].add([index], value, "REPLACE")
    weld(mesh, 0.00015, 0.00008)
    return obj


def weld(mesh, distance, degenerate):
    # The model has fine slivers and non-manifold edges. Split only those edges
    # to keep Blender's collapse operation from pinning adjacent faces.
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=distance)
    bmesh.ops.dissolve_degenerate(bm, edges=list(bm.edges), dist=degenerate)
    bmesh.ops.split_edges(bm, edges=[e for e in bm.edges if len(e.link_faces) > 2])
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()


def joint_bytes(vertex):
    influences = sorted(((g.weight, g.group) for g in vertex.groups), reverse=True)[:4]
    total = sum(w for w, _ in influences)
    assert total > 0
    weights = [round(255 * w / total) for w, _ in influences]
    weights[0] += 255 - sum(weights)
    padding = [0] * (4 - len(weights))
    return [i for _, i in influences] + padding + weights + padding


def write_mesh(mesh, path, target):
    uvs = mesh.uv_layers.active.uv
    packed = {}
    indices = []
    for triangle in mesh.loop_triangles:
        if triangle.area < 1e-9:
            continue
        for loop_id in triangle.loops:
            v = mesh.vertices[mesh.loops[loop_id].vertex_index]
            uv = uvs[loop_id].vector
            normal = v.normal if v.normal.dot(triangle.normal) > 0.01 else triangle.normal
            assert all(math.isfinite(x) for x in v.co)
            # Collapse may extrapolate a seam by part of a texel. Keep sampling
            # on the intended edge of the atlas instead of wrapping to the other.
            assert abs(normal.length - 1) < 1e-4 and all(-0.001 <= x <= 1.001 for x in uv)
            uv = [min(1.0, max(0.0, x)) for x in uv]
            key = VERTEX.pack(*v.co, *normal, *uv, *joint_bytes(v))
            indices.append(packed.setdefault(key, len(packed)))
    assert len(packed) <= 65535 and abs(len(indices) // 3 - target) <= target * 0.05, (
        path, len(packed), len(indices) // 3, target
    )
    temp = path.with_suffix(".tmp")
    with temp.open("wb") as out:
        out.write(struct.pack("<II", len(packed), len(indices)))
        out.writelines(packed)
        out.write(struct.pack(f"<{len(indices)}H", *indices))
    temp.replace(path)
    print(path.stem, len(packed), "vertices,", len(indices) // 3, "triangles,", path.stat().st_size, "bytes")


def prepare(hero):
    if not hero.isascii() or not hero.isalpha():
        raise ValueError(f"Invalid hero ID: {hero}")
    folder = ROOT / hero if hero == "paladin" else ROOT / "roster" / hero
    budgets = (9600, 22000) if hero == "paladin" else (7100, 16000)
    start = time.perf_counter()
    body = build_object(folder)
    modifier = body.modifiers.new("LOD", "DECIMATE")
    modifier.decimate_type = "COLLAPSE"
    modifier.use_collapse_triangulate = True
    for name, target in zip(("high", "low"), reversed(budgets)):
        modifier.ratio = target / len(body.data.polygons)
        evaluated = body.evaluated_get(bpy.context.evaluated_depsgraph_get())
        if name == "low" and len(evaluated.data.polygons) > target * 1.05:
            # Loose trim on some costumes pins the collapse above the mobile
            # budget. Weld sub-4 mm details only after saving the full model.
            weld(body.data, 0.004, 0.002)
            modifier.ratio = target * 0.93 / len(body.data.polygons)
            evaluated = body.evaluated_get(bpy.context.evaluated_depsgraph_get())
        write_mesh(evaluated.data, folder / (name + ".mesh"), target)
    mesh = body.data
    bpy.data.objects.remove(body, do_unlink=True)
    bpy.data.meshes.remove(mesh)
    print(f"{hero} preparation: {time.perf_counter() - start:.2f}s")


heroes = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
for hero in heroes or ["paladin"]:
    prepare(hero)
