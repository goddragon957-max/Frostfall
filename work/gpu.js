'use strict';
function createRenderer(canvas,art){
  const mobile=matchMedia('(pointer:coarse)').matches;
  const gl=canvas.getContext('webgl2',{antialias:!mobile,alpha:false,powerPreference:'high-performance'});
  if(!gl)return createSoftware(canvas,art);
  const vs=`#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec4 paint;
    uniform mat4 camera;
    out vec3 pos;
    out vec3 n;
    out vec4 surface;
    out vec3 bary;
    void main(){
      pos=position;n=normal;surface=paint;
      int corner=gl_VertexID%3;
      bary=corner==0?vec3(1.,0.,0.):corner==1?vec3(0.,1.,0.):vec3(0.,0.,1.);
      gl_Position=camera*vec4(position,1.);
    }`;
  // A dedicated vertex program keeps palette lookups out of the scenery and horde draws.
  const skinVS=`#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec2 uv;
    layout(location=3) in uvec4 joints;
    layout(location=4) in vec4 weights;
    layout(std140) uniform Palette { mat4 bone[52]; };
    uniform mat4 camera;
    out vec3 pos;
    out vec3 n;
    out vec4 surface;
    out vec3 bary;
    void main(){
      mat4 skin=weights.x*bone[joints.x]+weights.y*bone[joints.y]
               +weights.z*bone[joints.z]+weights.w*bone[joints.w];
      pos=(skin*vec4(position,1.)).xyz;
      n=normalize(mat3(skin)*normal);
      surface=vec4(uv,0.,0.);
      bary=vec3(0.);
      gl_Position=camera*vec4(pos,1.);
    }`;
  const fragment=`
    precision highp float;
    precision highp sampler2DShadow;
    in vec3 pos;
    in vec3 n;
    in vec4 surface;
    in vec3 bary;
    uniform sampler2D paving,stone,rose,puddle,regalia,frost;
    uniform vec2 viewport;
    uniform float time;
    uniform vec3 feet[17];
    uniform int footCount;
    uniform sampler2DShadow depthTex;
    uniform mat4 sunMatrix;
    uniform vec3 eye,target;
    uniform vec4 bulbs[20];
    uniform vec3 hues[20];
    uniform int count;
    uniform bool props;
    uniform float mapScale;
    uniform int realm;
    uniform float timeStop;
    out vec4 pixel;
    const vec3 sun=vec3(-.48666,.8111,-.32444);
    float shadow(vec3 normal){
      vec4 q=sunMatrix*vec4(pos+normal*1.1,1.);
      vec3 p=q.xyz*.5+.5;
      if(any(greaterThan(abs(p.xy-.5),vec2(.498))))return 1.;
      p.z-=.00038;
      vec2 off=vec2(.00036,.00036);
      return .25*(texture(depthTex,p+vec3(off,0.))+texture(depthTex,p-vec3(off,0.))
       +texture(depthTex,p+vec3(off.x,-off.y,0.))+texture(depthTex,p+vec3(-off.x,off.y,0.)));
    }
    // A shallow sheet of rainwater over fitted masonry. The reflection is
    // reprojected from a real mirrored camera, then broken up by stone and rain.
    vec2 rainRipple(vec2 p){
      vec2 tile=floor(p);
      vec2 id=fract(tile*vec2(.1031,.11369));
      id+=dot(id,id.yx+31.32);
      vec2 rnd=fract((id.xx+id.yy)*id);
      float age=fract(time*.92+rnd.y);
      vec2 d=fract(p)-.25-rnd*.5;
      float r=length(d);
      float u=abs(r-.235*age);
      return d*(1.-smoothstep(.0,.025,u))*(1.-age)*.24;
    }
    float feetShadow(vec2 p){
      float shade=0.;
      for(int j=0;j<17;j++){
        if(j>=footCount)break;
        vec2 d=(p-feet[j].xy)*feet[j].z;
        float r2=dot(d,d);
        if(r2<1.){
          float f=1.-r2;
          shade=max(shade,(.30+.45*f*f)*f*f);
        }
      }
      return 1.-shade;
    }
    float surfaceNoise(vec2 p){
      vec2 i=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      vec4 k=vec4(i.x+57.*i.y)+vec4(0.,1.,57.,58.);
      vec4 a=fract(k*.1031);
      a*=a+33.33;a*=a+a;
      vec4 h=fract(a);
      return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
    }
    vec3 flagstone(vec2 p,float distanceToCenter,vec3 viewDir,inout vec3 N,out float wet,out vec3 reflection){
      vec2 uv=p/463.+.5;
      vec2 crest=p/990.+vec2(.5,.482);
      float carved=1.-smoothstep(233.,245.,distanceToCenter);
      float weather=surfaceNoise(p*.005)*.61+surfaceNoise(p*.017)*.29+surfaceNoise(p*.073)*.10;
      float soil=smoothstep(490.,805.,length(p*vec2(.94,1.23))+(weather-.5)*315.);
      vec3 raw=mix(texture(paving,uv).rgb,texture(rose,crest).rgb,carved);
      vec3 grit=texture(stone,uv*2.93).rgb;
      float pooled=smoothstep(.54,.67,weather-.36*(raw.g-.35));
      float relief=mix(1.,.51,pooled);
      // Height is sampled in the tangent plane, independent of camera rotation.
      vec2 offset=(raw.g-.31)*viewDir.xz*relief*4.5;
      uv+=offset/463.;
      crest+=offset/990.;
      vec3 tex=mix(texture(paving,uv).rgb,texture(rose,crest).rgb,carved);
      vec2 px=vec2(1.25,0.);
      vec2 slope=mix(vec2(texture(paving,uv+px/463.).g,texture(paving,uv+px.yx/463.).g),
        vec2(texture(rose,crest+px/990.).g,texture(rose,crest+px.yx/990.).g),carved)-tex.g;
      vec2 wave=rainRipple(p/48.);
      slope=clamp(slope*relief*1.36,vec2(-.39),vec2(.39))+wave;
      N=normalize(vec3(-slope.x,1.,-slope.y));
      wet=(.21+.72*pooled+.12*weather)*(1.-.65*soil);
      vec2 uvReflect=gl_FragCoord.xy/viewport+slope*.062;
      vec3 mirrored=texture(puddle,uvReflect).rgb;
      vec3 skyGlow=vec3(.19,.24,.32)*(.4+weather);
      reflection=(mirrored*.48+skyGlow*.32)*wet*wet*(.45+.62*(1.-viewDir.y));
      reflection+=vec3(.44,.56,.65)*length(wave)*wet*4.8;
      tex*=.87+.3*grit.g;
      tex=mix(tex,grit*vec3(.65,.59,.53),soil*.74);
      float damp=1.-.31*pooled-.34*soil;
      float beam=.78+.34*smoothstep(.12,.86,surfaceNoise((p+vec2(time*.9,0.))*.0029));
      return tex*vec3(.91,.91,.94)*damp*beam;
    }
    void main(){
      vec3 v=normalize(eye-pos);
      vec3 N=normalize(dot(v,n)<0.?-n:n);
      #ifdef HERO_SKIN
      int mat=0;
      vec3 base=texture(armor,surface.xy,-.3).rgb;
      float brass=smoothstep(.07,.26,base.r-base.b)*smoothstep(.08,.27,base.g);
      float cloth=smoothstep(.38,.83,max(base.r,max(base.g,base.b)));
      float metal=max(brass,smoothstep(.14,.47,base.g))*(1.-.65*cloth);
      base*=mix(vec3(1.10,1.21,1.34),vec3(1.44,1.27,.94),brass)*(1.-.19*cloth);
      base=mix(base,hitTint.rgb,hitTint.a);
      #else
      int mat=int(surface.w+.5);
      vec3 base=surface.rgb;
      #endif
      float eyeDist=length(eye-pos);
      if(props&&pos.y>20.){
        vec2 delta=pos.xz-target.xz,front=normalize(eye.xz-target.xz);
        float along=dot(front,delta),side=abs(dot(front.yx*vec2(-1.,1.),delta));
        if(along>95. && side<255.+along*.21 && pos.y>max(22.,(along-130.)*.31)) discard;
      }
      if(mat>=9){
        int quad=(mat-9)%4;
        vec2 cell=vec2(float(quad%2),float(quad/2));
        vec2 uv=surface.xy*.474+.013+cell*.5;
        vec3 swatch=texture(regalia,uv,-.54).rgb;
        if(mat>=13){
          base=texture(frost,uv,-.67).rgb;
          if(mat==13)base*=vec3(1.08,.995,.98);
          if(mat==14)base*=vec3(1.08,1.045,.99);
          mat=mat==15?6:0;
        }else if(mat<11){
          base=swatch*(mat==9?vec3(1.22,1.33,1.58):vec3(1.15,.96,1.03));
          base+=mat==9?vec3(.012,.022,.049):vec3(.05,.016,.006);
          mat=5;
        }else{
          base=swatch*(mat==11?vec3(1.17,1.34,1.52):vec3(1.08,1.02,.94));
          mat=1;
        }
        if(surface.z>.5)base=mix(base,surface.z<1.5?vec3(1.6,1.8,2.):surface.z<2.5?vec3(.19,.76,1.):vec3(1.,.19,.13),.58);
      }
      float gloss=.048,gain=1.,pool=0.,contact=1.;
      #ifdef HERO_SKIN
      gloss=mix(.1,.68,metal);
      gain=mix(1.27,1.01,cloth);
      #endif
      float radius=length(pos.xz-vec2(1050.,945.946));
      vec3 lake=vec3(0.);
      if(mat==4){
        base=flagstone(pos.xz-vec2(1050.,945.946),radius,v,N,pool,lake);
        if(realm==1){
          float moss=smoothstep(.34,.75,surfaceNoise(pos.xz*.012)+.18*surfaceNoise(pos.xz*.083));
          base*=mix(vec3(.68,1.06,1.02),vec3(.48,1.17,.59),moss);
          lake*=vec3(.45,1.17,1.);
        }else if(realm==2){
          float vein=abs(surfaceNoise(pos.xz*.009)+.09*surfaceNoise(pos.xz*.085)-.51);
          float fissure=(1.-smoothstep(.001,.013,vein))*smoothstep(207.,300.,radius);
          base*=vec3(.85,.55,.48);
          lake=lake*.21+vec3(.91,.174,.018)*fissure*(.55+.25*sin(time+radius*.023));
          pool*=.16;
        }else if(realm==3){
          // Stage 2: Glacial Frozen Crypt — mirror ice floor + crystalline sapphire fractures
          float crack=abs(surfaceNoise(pos.xz*.016)+.14*surfaceNoise(pos.xz*.071)-.52);
          float iceLine=1.-smoothstep(.002,.024,crack);
          float frostSheet=smoothstep(.25,.78,surfaceNoise(pos.xz*.007));
          base=mix(base*vec3(.76,1.08,1.34),vec3(.56,.82,1.02),frostSheet*.48);
          base+=vec3(.34,.66,.92)*iceLine*.55;
          pool=max(pool,.78);
          lake=lake*vec3(.72,1.18,1.46)+vec3(.12,.38,.58)*iceLine*(.65+.25*sin(time*1.4+radius*.014));
        }else if(realm==4){
          // Stage 3: Abyssal Molten Sanctum — obsidian tiles + pulsing magma rivers
          float v1=abs(surfaceNoise(pos.xz*.0085)+.13*surfaceNoise(pos.xz*.062)-.5);
          float v2=abs(surfaceNoise(pos.xz*.019+vec2(7.3,2.9))-.5);
          float fissure=(1.-smoothstep(.001,.024,v1))*smoothstep(155.,265.,radius);
          float micro=(1.-smoothstep(.001,.014,v2))*smoothstep(190.,320.,radius)*.65;
          float magma=clamp(fissure+micro,0.,1.);
          float pulse=.72+.28*sin(time*2.1+radius*.019);
          base*=vec3(.44,.35,.42);
          lake=lake*vec3(.36,.14,.11)+mix(vec3(1.18,.21,.025),vec3(1.45,.72,.14),magma*magma)*magma*pulse;
          pool*=.22;
        }
        contact=feetShadow(pos.xz);
        gloss=.065+pool*.43+(realm==3?.28:0.);
      }else if(mat==3 || mat==7){
        vec2 st=abs(N.y)>.7?pos.xz:vec2(abs(N.x)>.69?pos.z:pos.x,-pos.y);
        vec3 grain=texture(stone,st/176.).rgb;
        float weather=surfaceNoise(st*.019);
        if(mat==7){
          vec2 lattice=abs(fract(vec2(st.x+st.y,st.x-st.y)/13.)-.5);
          float lead=smoothstep(.01,.135,min(lattice.x,lattice.y));
          base*=mix(.19,1.17+grain.g*.76+weather*.35,lead);
        }else{
          vec3 streak=texture(stone,st*vec2(.012,.003)).rgb;
          base*=.13+grain*1.42+streak*.45;
          base=mix(base,base*vec3(.56,.61,.43),smoothstep(.6,.82,weather)*(1.-smoothstep(0.,93.,pos.y)));
          gain=.53+.47*smoothstep(0.,86.,pos.y);
          float gx=texture(stone,st/176.+vec2(.007,0)).g-grain.g;
          float gy=texture(stone,st/176.+vec2(0,.007)).g-grain.g;
          N=normalize(N+(abs(N.y)>.7?vec3(-gx,0.,-gy):vec3(-gx,gy,-gx))*.98);
          gloss=.10;
        }
      }else if(mat==1){
        gloss=.81;
        gain=.89;
      }else if(mat==5||mat==6){
        // Velvet and the short pale mantle catch the light at their edges.
        gloss=.026;gain=.86;
      }
      if(!props&&mat==6){
        base*=.86;
        gloss=.1;
      }
      float vis=shadow(N);
      float sky=N.y*.5+.5,df=max(0.,dot(N,sun));
      float fresnel=clamp(1.-dot(N,v),0.,1.);
      float rim=fresnel*fresnel*fresnel;
      vec3 ambient=mix(vec3(.19,.155,.152),vec3(.43,.48,.565),sky);
      vec3 moon=vec3(.62,.68,.79);
      vec3 illumination=ambient+df*moon*vis;
      float spec=pow(max(0.,dot(N,normalize(v+sun))),mat==1?56.:mat==4?66.:23.);
      vec3 reflected=gloss*(vec3(.62,.79,.98)*spec*vis+vec3(.52,.62,.71)*rim*.31);
      if(mat==1){
        vec3 R=reflect(-v,N);
        float band=smoothstep(.13,.38,R.y)-smoothstep(.48,.68,R.y);
        float bevel=pow(max(.0,dot(R,vec3(.81,.34,-.47))),18.);
        vec3 polish=mix(vec3(.17,.112,.074),vec3(.24,.3,.41),smoothstep(-.4,.63,R.y));
        reflected+=(polish*(.46+band*1.5)+.46*bevel)*base;
      }
      if(!props){
        illumination+=.17;
        reflected+=vec3(.19,.32,.43)*rim;
        #ifdef HERO_SKIN
        // A cool sky reflection breaks up the dark steel against the stone floor.
        float horizon=reflect(-v,N).y;
        float skyBand=smoothstep(-.05,.24,horizon)*(1.-smoothstep(.33,.82,horizon));
        reflected+=mix(vec3(.16,.22,.32),vec3(.36,.22,.08),brass)*metal*(.21+skyBand);
        reflected+=vec3(1.,.68,.28)*rim*(.19+.39*metal);
        #endif
        if(mat==5||mat==6){
          reflected+=base*(mat==5?.42:.69)*fresnel*fresnel;
          gain*=.68+.32*smoothstep(0.,84.,pos.y);
        }
      }
      for(int i=0;i<20;i++){
        if(i>=count)break;
        vec3 L=bulbs[i].xyz-pos;
        float r=bulbs[i].w,d2=dot(L,L);
        if(d2>r*r)continue;
        vec3 D=L*inversesqrt(max(.001,d2));
        float att=1.-sqrt(d2)/r;
        vec3 tint=hues[i]*att*att;
        illumination+=tint*(.29+1.64*max(0.,dot(N,D)));
        reflected+=tint*gloss*pow(max(0.,dot(N,normalize(D+v))),mat==4?30.:19.)*1.62;
      }
      vec3 col=(base*illumination*gain+reflected+lake)*contact;
      if(mat==2)col=base*1.28;
      if(mat==7)col=base;
      if(mat==8){
        float core=pow(max(0.,dot(-N,sun)),3.);
        vec2 uv=bary.xz+vec2(bary.y*.42,.0);
        vec3 veins=texture(frost,vec2(.529)+.428*uv).rgb;
        float edgeDist=min(bary.x,bary.z);
        float facet=1.-smoothstep(0.,max(fwidth(edgeDist),.018),edgeDist);
        col=base*(.29+.72*rim+.5*core)+veins*vec3(.59,.84,.95);
        col+=vec3(.16,.33,.38)*(facet+.37*sky)+vec3(.29,.57,.68)*spec;
      }
      vec3 highlights=max(vec3(0.),col-.69);
      col=min(col,vec3(.69))+highlights/(1.+highlights*2.74);
      float depth=eyeDist-distance(eye,target);
      float haze=smoothstep(135.,1370.*max(1.,mapScale*.85),depth);
      float edge=smoothstep(820.*mapScale,1600.*mapScale,radius);
      float mist=smoothstep(250.,930.,depth)*(1.-smoothstep(0.,175.,pos.y))*
        surfaceNoise(pos.xz*.005+vec2(time*.051,time*.007));
      col=mix(col,vec3(.29,.347,.413),mist*.27);
      vec3 fogColor=realm==1?vec3(.082,.254,.301):realm==2?vec3(.32,.141,.097):realm==3?vec3(.092,.215,.335):realm==4?vec3(.28,.078,.066):vec3(.18,.207,.251);
      col=mix(col,fogColor,haze*.8);
      col=mix(col,realm==3?vec3(.04,.095,.16):realm==4?vec3(.11,.032,.034):vec3(.062,.072,.094),edge);
      if(timeStop>.01){
        float luma=dot(col,vec3(.299,.587,.114));
        vec3 frozenTone=mix(vec3(luma*.72,luma*.95,luma*1.32),vec3(luma*1.25,luma*1.05,luma*.65),smoothstep(.35,.9,luma));
        col=mix(col,frozenTone,clamp(timeStop,0.,1.)*.68);
      }
      pixel=vec4(col,1.);
    }`;
  function compile(type,src){
    const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
    return sh;
  }
  function program(frag,skinned=false){
    const p=gl.createProgram();
    const header='#version 300 es\n'+(skinned?'#define HERO_SKIN\nuniform highp sampler2D armor;\nuniform highp vec4 hitTint;\n':'');
    gl.attachShader(p,compile(gl.VERTEX_SHADER,skinned?skinVS:vs));gl.attachShader(p,compile(gl.FRAGMENT_SHADER,header+frag));gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    const loc=name=>gl.getUniformLocation(p,name);
    return {p,time:loc('time'),viewport:loc('viewport'),feet:loc('feet[0]'),footCount:loc('footCount'),cam:loc('camera'),props:loc('props'),eye:loc('eye'),target:loc('target'),sun:loc('sunMatrix'),bulbs:loc('bulbs[0]'),hues:loc('hues[0]'),count:loc('count'),mapScale:loc('mapScale'),realm:loc('realm'),timeStop:loc('timeStop'),hitTint:loc('hitTint')};
  }
  const depthFragment='precision highp float;void main(){}';
  const reflectionFragment=`
    precision highp float;
    in vec3 pos;
    in vec3 n;
    in vec4 surface;
    out vec4 pixel;
    void main(){
      if(pos.y<=2.)discard;
      float lit=.39+.47*max(0.,dot(normalize(n),vec3(-.49,.81,-.32)));
      int material=int(surface.a+.5);
      float energy=material==2?1.8:material==7?1.12:lit;
      #ifdef HERO_SKIN
      vec3 tint=mix(texture(armor,surface.xy).rgb,hitTint.rgb,hitTint.a);
      #else
      vec3 tint=surface.rgb;
      if(surface.a>8.5)tint=surface.a>10.5?vec3(.42,.48,.54):surface.a<9.5?vec3(.06,.19,.31):vec3(.27,.055,.07);
      #endif
      pixel=vec4(tint*energy,1.);
    }`;
  const main=program(fragment),shadows=program(depthFragment),bounce=program(reflectionFragment);
  gl.useProgram(main.p);
  function texture(src,i,name){
    gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.uniform1i(gl.getUniformLocation(main.p,name),i);
  }
  texture(art.cobble,0,'paving');texture(art.stone,1,'stone');texture(art.rose,3,'rose');texture(art.regalia,5,'regalia');texture(art.frost,6,'frost');
  const size=Math.min(mobile?1024:2048,gl.getParameter(gl.MAX_TEXTURE_SIZE)),depth=gl.createTexture();
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,depth);
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,size,size);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.uniform1i(gl.getUniformLocation(main.p,'depthTex'),2);
  const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Depth map unavailable');
  const target=[1050,20,946];
  const makeSun=scale=>V3.matrix([1/(1380*scale),0,0,0,0,1/(1380*scale),0,0,0,0,-1/(2400*Math.max(1,scale*.85)),0,0,0,0,1],V3.look(V3.add(target,[-1152*scale,1920*scale,-768*scale]),target));
  let curScale=1,sun=makeSun(1);
  gl.uniformMatrix4fv(main.sun,false,sun);
  gl.uniform1f(main.mapScale,1);
  gl.enable(gl.DEPTH_TEST);
  function batch(){
    const vao=gl.createVertexArray(),buffer=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===2?4:3,gl.FLOAT,false,40,i*12)}
    return {vao,buffer};
  }
  const env=batch(),live=batch();let saved=null;
  const bodyMeshes=new WeakMap(),noTint=new Float32Array(4);
  let body=null,heroSkin=null,skinFailed=false;
  function prepareSkin(){
    const color=program(fragment,true),mirror=program(reflectionFragment,true),depth=program(depthFragment,true);
    for(const shader of [color,mirror,depth]){
      gl.uniformBlockBinding(shader.p,gl.getUniformBlockIndex(shader.p,'Palette'),0);
      gl.useProgram(shader.p);
      gl.uniform1i(gl.getUniformLocation(shader.p,'armor'),7);
      gl.uniform1i(gl.getUniformLocation(shader.p,'depthTex'),2);
    }
    const palette=gl.createBuffer(),albedo=gl.createTexture();
    gl.bindBuffer(gl.UNIFORM_BUFFER,palette);
    gl.bufferData(gl.UNIFORM_BUFFER,52*16*4,gl.DYNAMIC_DRAW);
    gl.bindBufferBase(gl.UNIFORM_BUFFER,0,palette);
    return {color,mirror,depth,palette,albedo,source:null};
  }
  function bindSkinMesh(mesh){
    const cached=bodyMeshes.get(mesh);
    if(cached)return cached;
    const vao=gl.createVertexArray(),vertices=gl.createBuffer(),indices=gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
    gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
    for(let i=0;i<5;i++)gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,40,0);
    gl.vertexAttribPointer(1,3,gl.FLOAT,false,40,12);
    gl.vertexAttribPointer(2,2,gl.FLOAT,false,40,24);
    gl.vertexAttribIPointer(3,4,gl.UNSIGNED_BYTE,40,32);
    gl.vertexAttribPointer(4,4,gl.UNSIGNED_BYTE,true,40,36);
    const batch={vao,vertices,indices,count:mesh.indices.length,tint:noTint};
    bodyMeshes.set(mesh,batch);
    return batch;
  }
  function releaseHeroMesh(mesh){
    const batch=bodyMeshes.get(mesh);
    if(!batch)return;
    if(body===batch)body=null;
    gl.deleteVertexArray(batch.vao);
    gl.deleteBuffer(batch.vertices);
    gl.deleteBuffer(batch.indices);
    bodyMeshes.delete(mesh);
  }
  function setHero(pose){
    body=null;
    if(!pose||skinFailed||!pose.texture||!pose.mesh?.indices?.length||!pose.mesh.vertices?.byteLength||
      pose.mesh.vertices.byteLength%40||pose.skin?.length!==52*16)return false;
    try{
      if(!heroSkin)heroSkin=prepareSkin();
      if(heroSkin.source!==pose.texture){
        gl.activeTexture(gl.TEXTURE7);
        try{
          gl.bindTexture(gl.TEXTURE_2D,heroSkin.albedo);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pose.texture);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
          heroSkin.source=pose.texture;
        }finally{
          // Reflection target reallocation operates on unit four.
          gl.activeTexture(gl.TEXTURE4);
        }
      }
      gl.bindBuffer(gl.UNIFORM_BUFFER,heroSkin.palette);
      gl.bufferSubData(gl.UNIFORM_BUFFER,0,pose.skin);
      body=bindSkinMesh(pose.mesh);
      body.tint=pose.tint||noTint;
      return true;
    }catch(error){
      skinFailed=true;
      console.warn('Hero skin unavailable, using the standard rig.',error);
      return false;
    }
  }
  function drawSkin(shader,camera){
    gl.useProgram(shader.p);
    gl.uniformMatrix4fv(shader.cam,false,camera);
    if(shader.hitTint)gl.uniform4fv(shader.hitTint,body.tint);
    gl.bindVertexArray(body.vao);
    gl.drawElements(gl.TRIANGLES,body.count,gl.UNSIGNED_SHORT,0);
  }
  // A reduced-resolution reflection pass avoids a second full lighting pass.
  const pond=gl.createFramebuffer(),pondDepth=gl.createTexture(),water=gl.createTexture();
  gl.activeTexture(gl.TEXTURE4);
  gl.bindTexture(gl.TEXTURE_2D,pondDepth);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.bindTexture(gl.TEXTURE_2D,water);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
  gl.uniform1i(gl.getUniformLocation(main.p,'puddle'),4);
  const reflectedCamera=new Float32Array(16);
  let rw=0,rh=0,frameCount=0,pondReady=false;
  function reflectScene(cam,world,actors,scaleShift=2){
    gl.bindFramebuffer(gl.FRAMEBUFFER,pond);
    const w=Math.max(1,canvas.width>>scaleShift),h=Math.max(1,canvas.height>>scaleShift);
    if(w!==rw||h!==rh){
      rw=w;rh=h;
      // Android WebView can reject resizing an attached depth renderbuffer.
      // Use a depth texture, as in the shadow pass, and restore the water sampler.
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D,pondDepth);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT16,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_SHORT,null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,pondDepth,0);
      gl.bindTexture(gl.TEXTURE_2D,water);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,water,0);
      pondReady=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
    }
    if(!pondReady)return;
    gl.viewport(0,0,w,h);gl.clearColor(.16,.207,.268,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    reflectedCamera.set(cam.vp);
    for(let j=4;j<8;j++)reflectedCamera[j]*=-1;
    gl.useProgram(bounce.p);gl.uniformMatrix4fv(bounce.cam,false,reflectedCamera);
    gl.bindVertexArray(env.vao);gl.drawArrays(gl.TRIANGLES,0,world.length/10);
    gl.bindVertexArray(live.vao);gl.drawArrays(gl.TRIANGLES,0,actors.length/10);
    if(body)drawSkin(heroSkin.mirror,reflectedCamera);
  }
  const contacts=new Float32Array(17*3);
  const bulbs=new Float32Array(80),hues=new Float32Array(60);
  function render(world,actors,cam,lights,time,feet,quality=1,mapScale=1,realm='abbey',timeStop=0){
    frameCount++;
    if(Math.abs(mapScale-curScale)>.01){
      curScale=mapScale;sun=makeSun(curScale);
      gl.useProgram(main.p);gl.uniformMatrix4fv(main.sun,false,sun);gl.uniform1f(main.mapScale,curScale);
    }
    const footCount=Math.min(feet.length,17);
    for(let i=0;i<footCount;i++)contacts.set(feet[i],3*i);
    if(world!==saved){
      gl.bindBuffer(gl.ARRAY_BUFFER,env.buffer);gl.bufferData(gl.ARRAY_BUFFER,world.data.subarray(0,world.length),gl.STATIC_DRAW);saved=world;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,live.buffer);gl.bufferData(gl.ARRAY_BUFFER,actors.data.subarray(0,actors.length),gl.STREAM_DRAW);
    if(quality>=1){
      reflectScene(cam,world,actors,2);
    }else if(quality>=.5){
      if((frameCount&1)===1||!rw)reflectScene(cam,world,actors,3);
    }else if(!rw){
      reflectScene(cam,world,actors,3);
    }
    if(quality>=.5||(frameCount&1)===1||frameCount<=2){
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,size,size);gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(shadows.p);gl.uniformMatrix4fv(shadows.cam,false,sun);
      gl.bindVertexArray(env.vao);gl.drawArrays(gl.TRIANGLES,0,world.length/10);
      gl.bindVertexArray(live.vao);gl.drawArrays(gl.TRIANGLES,0,actors.length/10);
      if(body)drawSkin(heroSkin.depth,sun);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);
    if(realm==='crypt')gl.clearColor(.05,.12,.21,1);
    else if(realm==='sanctum')gl.clearColor(.14,.04,.045,1);
    else gl.clearColor(.07,.096,.137,1);
    gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
    gl.useProgram(main.p);gl.uniformMatrix4fv(main.cam,false,cam.vp);
    const realmId=realm==='grove'?1:realm==='forge'?2:realm==='crypt'?3:realm==='sanctum'?4:0;
    gl.uniform1i(main.realm,realmId);
    gl.uniform1f(main.timeStop,timeStop);
    gl.uniform3fv(main.eye,cam.eye);gl.uniform3fv(main.target,cam.target);
    gl.uniform1f(main.time,time);gl.uniform2f(main.viewport,canvas.width,canvas.height);
    gl.uniform1i(main.footCount,footCount);gl.uniform3fv(main.feet,contacts);
    const n=Math.min(lights.length,20);
    for(let i=0;i<n;i++){bulbs.set(lights[i].slice(0,4),i*4);hues.set(lights[i].slice(4,7),i*3)}
    gl.uniform1i(main.count,n);gl.uniform4fv(main.bulbs,bulbs);gl.uniform3fv(main.hues,hues);
    gl.uniform1i(main.props,1);gl.bindVertexArray(env.vao);gl.drawArrays(gl.TRIANGLES,0,world.length/10);
    gl.uniform1i(main.props,0);gl.bindVertexArray(live.vao);gl.drawArrays(gl.TRIANGLES,0,actors.length/10);
    if(body){
      const color=heroSkin.color;
      gl.useProgram(color.p);
      gl.uniformMatrix4fv(color.sun,false,sun);
      gl.uniform1f(color.mapScale,curScale);
      gl.uniform1i(color.realm,realmId);gl.uniform1f(color.timeStop,timeStop);
      gl.uniform3fv(color.eye,cam.eye);gl.uniform3fv(color.target,cam.target);
      gl.uniform1f(color.time,time);
      gl.uniform1i(color.count,n);gl.uniform4fv(color.bulbs,bulbs);gl.uniform3fv(color.hues,hues);
      drawSkin(color,cam.vp);
    }
  }
  return {render,setHero,releaseHeroMesh};
}
