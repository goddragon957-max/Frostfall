# 서리의 잔향 4.1 · 영웅의 서약 (Frostfall HD)

> 라이브 PWA: https://frostfall-survivors.vercel.app

로비에서 영웅(23종)과 전장(5곳)을 고른 뒤 원하는 모드를 누르세요. 외부 npm 런타임 의존성 0개의 순수 WebGL2 3D 액션 RPG + 뱀서라이크 오프라인 PWA입니다.

- **서리 서바이버즈**: 쏟아지는 호드를 처치해 레벨을 올리고 무기를 진화시키며, 10분에 등장하는 스테이지별 고유 보스를 격파한 뒤 무한 모드로 이어갈 수 있습니다.
- **잿빛 봉인 돌파**: 세 곳의 봉인을 찾아 돌파하고 스테이지 최종 보스와 맞섭니다.

서바이버즈 승리 시 보상이 바로 저장됩니다. 무한 모드는 같은 판으로 이어지며, 전투가 끝나거나 로비로 돌아오면 승리 이후 추가로 획득한 보상만 반영됩니다.

## 4.1 영웅의 서약

성기사에 이어 나머지 22명도 각자 다른 OpenGame 모델을 사용합니다. 52개 관절로 대기, 이동, 기본 공격, 두 스킬, 회피, 피격과 궁극기를 표현합니다. 손목에 연결한 무기는 기존 게임의 장비를 재사용합니다. 이동 거리와 공격 판정은 기존 전투 규칙을 따릅니다.

**설정 → 영웅 모델**에서 화질을 바꿀 수 있습니다. 4.0의 성기사 설정은 첫 실행 시 전체 영웅 설정으로 이어집니다. 진행 기록과 숨은 영웅 해금 조건은 그대로입니다.

| 설정 | 로비와 전투에서 보이는 모델 |
| --- | --- |
| 자동 (기본) | 모바일과 전투에서는 경량화한 새 모델, 여유가 있는 넓은 PC 로비에서는 고화질 모델 |
| 고화질 | 로비와 전투 모두 고화질 모델 |
| 경량 | 기존 영웅 모델과 동작을 사용하고 새 모델 다운로드를 생략 |

새 영웅 22명의 본체는 모바일용 삼각형 7,063~7,213개, 고화질 16,018~16,084개입니다. 성기사는 각각 9,615개와 22,039개입니다.

- **웹 및 설치형 PWA**는 선택한 영웅의 데이터만 요청합니다. 불러온 영웅은 브라우저 캐시가 유지되는 동안 오프라인에서도 사용할 수 있습니다. 처음 고르는 영웅이 오프라인이거나 기기가 WebGL2 또는 압축 해제를 지원하지 않으면 기존 모델이 표시됩니다.
- **단일 HTML**은 23명의 데이터를 전부 내장합니다. 첫 실행부터 인터넷 없이 새 모델을 사용할 수 있습니다.

### 영웅별 모델과 대표 동작

| 영웅 | OpenGame 원본 | 게임 내 표현 |
| --- | --- | --- |
| 서리술사 | [Eryndor Frostbough](https://opengame.io/gcd/eryndor-frostbough) | 서리 지팡이로 전방 시전, 두 손으로 지면 강타 |
| 성기사 | [Istra Bastion of Caldera](https://opengame.io/gcd/istra-bastion-of-caldera) | 검과 방패로 베기, 방어와 힘 모으기 |
| 그림자 암살자 | [Omid Bahrami](https://opengame.io/gcd/omid-bahrami) | 쌍단검 찌르기와 양방향 베기 |
| 화염 대마도사 | [Anahit Vardanyan](https://opengame.io/gcd/anahit-vardanyan) | 화염구와 양손 폭발, 소환 |
| 바람궁수 | [Galen Fernstride](https://opengame.io/gcd/galen-fernstride) | 장궁 당기기, 사격과 슬라이딩 |
| 뇌전술사 | [Nyxara Kael, Maelstrom](https://opengame.io/gcd/storm-empress-villain-nyx) | 전방을 쓸어내는 시전, 양손 광선 |
| 영혼수확자 | [Caelum Hourglass-Bone](https://opengame.io/gcd/armored-lich-chronos) | 대낫 베기와 회전 공격 |
| 광전사 | [Borak Stonehoof](https://opengame.io/gcd/borak-stonehoof) | 대형 도끼 휘두르기와 포효 |
| 파도술사 | [Thalassa Silvershore](https://opengame.io/gcd/thalassa-silvershore) | 삼지창 찌르기와 지면 강타 |
| 대지술사 | [Orlaith Skarn](https://opengame.io/gcd/orlaith-skarn) | 망치 휘두르기와 도약 공격 |
| 연금술사 | [Rowanbell Willowisp](https://opengame.io/gcd/rowanbell-willowisp) | 투척과 치유, 화염구 |
| 철벽수호자 | [Draven Cobaltmaw](https://opengame.io/gcd/draven-cobaltmaw) | 방패 방어와 발차기 |
| 별빛악사 | [Melodia Treble](https://opengame.io/gcd/anime-magical-musician-lyra) | 하프와 함께 치유 및 광역 시전 |
| 권법가 | [Dawa Tsering, Gyre](https://opengame.io/gcd/magneto-monk-dawa) | 복싱 자세에서 연속 주먹과 돌려차기 |
| 가시지기 | [Oisin Connolly](https://opengame.io/gcd/oisin-connolly) | 나무 지팡이로 뿌리 소환과 치유 |
| 시간술사 | [Klaus Weber, Deadstop](https://opengame.io/gcd/shadow-clocksmith-villain-klaus) | 시간 장치와 전방 시전, 양손 광선 |
| 마탄사 | [Vespera Boone](https://opengame.io/gcd/vespera-boone) | 쌍권총 발도와 회전 조준 |
| 황혼의 예언자 | [Sushmita Banerjee](https://opengame.io/gcd/sushmita-banerjee) | 달 지팡이로 치유와 상향 시전 |
| 사령술사 | [Behzad Rostami](https://opengame.io/gcd/behzad-rostami) | 해골 지팡이와 소환, 지면 강타 |
| 천둥 궁수 | [Valen Sunspire](https://opengame.io/gcd/valen-sunspire) | 장궁 사격과 뇌전 광선 |
| 망령 군주 | [Lady Vespera Ossuary](https://opengame.io/gcd/armored-lich-vespera) | 도끼 베기와 회전 공격 |
| 천상의 발키리 | [Aelindra Solcrest](https://opengame.io/gcd/aelindra-solcrest) | 날개를 펼치고 창 찌르기와 상향 시전 |
| 시간의 대현자 | [Sorel Vesper of Cistern](https://opengame.io/gcd/sorel-vesper-of-cistern) | 시간 장치와 양손 광선, 지면 강타 |

### Android 에뮬레이터 측정

Android 16 WebView 134에서 화면 844×390, DPR 2, 렌더 버퍼 1477×683을 사용했습니다. 대성당 서바이버즈에서 적 36마리를 유지하고 자동 모드로 23명을 순차 측정했습니다. 영웅마다 1.2초 예열 후 약 3.2초 동안 기록한 4,220프레임을 합산했습니다.

| 측정값 | 결과 |
| --- | ---: |
| 전투 합산 | 57.19 FPS |
| 영웅별 평균 범위 | 49.38~60.03 FPS |
| 프레임 시간 95백분위 | 23.9 ms |
| WebGL 오류 | 0건 |

추가 측정까지 포함한 자동 모드 31회 합산은 54.96 FPS였습니다. 암살자는 자동 모드 재측정에서 36.77 FPS, 서리술사는 고화질 측정에서 36.84 FPS와 45.25 FPS를 기록했습니다. 세 화질을 포함한 40회 측정에서 7,219프레임 동안 그래픽 오류가 없었습니다.

PC의 RTX 5060 가속을 사용하는 에뮬레이터에서 짧게 측정했으므로 호스트 부하에 따라 편차가 있습니다. 실제 휴대폰의 발열, 장시간 플레이와 후반 대규모 전투 성능은 추가 검증이 필요합니다.

## 전장 및 고유 보스 (5개 바이옴)

| 전장 | 고유 보스 | 지형 & 환경 효과 |
| --- | --- | --- |
| 1. 잿빛 대성당 | 망령 군주 | 젖은 석판 실시간 반사 · 빗줄기 · 스테인드글라스 |
| 2. 빙결의 지하 납골당 | **서리 여제** | 빙판 반사 GLSL 셰이더 · 눈보라 · 냉기 간헐천 함정 |
| 3. 심연의 용암 성소 | **심연의 대군주** | 균열 용암 발광 셰이더 · 상승 불티 · 용암 고리 함정 |
| 달빛 수림 (외전) | 망령 군주 | 회복 샘 6곳에서 체력·마나 회복 (쿨타임 21초) |
| 잿불 용광로 (외전) | 심연의 대군주 | 분출구 8곳 경고 후 광역 폭발 |

## 영웅 23종 & 전 직업 궁극기 (ULT · `V` / `Shift`)

처음부터 20명을 선택할 수 있으며, 히든 영웅 3종을 해금할 수 있습니다.
- **망령 군주**: 보스 1회 격파 또는 누적 150킬 (비밀: 로비 문장 5연타)
- **천상의 발키리**: 무기 진화 1회 또는 누적 금화 300G (비밀: 잠긴 카드 7연타)
- **★ 히든 3 · 시간의 대현자**: 스테이지 3(심연의 용암 성소) 클리어 또는 누적 500킬 (비밀: 직업 설명창 9연타) — **궁극기 5초 전체 시간 정지**

### 3.0 신규 추가 영웅

| 영웅 | 기본 공격 F | 기술 Q | 기술 E | 회피 Space | 궁극기 V/Shift |
| --- | --- | --- | --- | --- | --- |
| 사령술사 | 영혼 화살 | 망자 폭발 (소환수 자폭) | 저주의 영역 | 영혼 도약 | 망자 군단 대소환 (해골 망령 4체) |
| 천둥 궁수 | 천둥 화살 (3D 장궁) | 충격 화살 | 번개 화살비 | 후방 도약 사격 | 뇌신의 일격 |
| ★ 시간의 대현자 | 시간 왜곡 탄 | 시공간 정지 | 중력 붕괴 | 시간 역행 (체력 복구) | **영원의 시간 정지 (5초)** |

### 기존 20영웅

| 영웅 | 기본 공격 F | 기술 Q | 기술 E | 회피 Space |
| --- | --- | --- | --- | --- |
| 서리술사 | 얼음 창 | 서리 폭발 | 얼음 가시 | 유령 걸음 |
| 성기사 | 성광 베기 | 심판의 파동 | 천상의 강타 | 수호 돌진 |
| 그림자 암살자 | 암영 3연단검 | 칼날 선풍 | 그림자 습격 | 그림자 도약 |
| 화염 대마도사 | 화염구 | 업화의 고리 | 유성 낙하 | 화염 점멸 |
| 망령 군주 | 심연 참격탄 | 군주의 강타 | 멸망의 낙인 | 어둠의 도약 |
| 천상의 발키리 | 천상의 빛창 | 성광 심판 | 천벌의 창비 | 비상 돌진 |
| 바람궁수 | 바람 화살 | 돌풍 | 쏟아지는 화살 | 바람 타기 |
| 뇌전술사 | 뇌광탄 | 번개 그물 | 낙뢰탑 | 전류 이동 |
| 영혼수확자 | 귀환의 낫 | 영혼 수확 | 저승문 | 망자의 길 |
| 광전사 | 핏빛 가르기 | 전장의 포효 | 대지 쪼개기 | 쇄도 |
| 파도술사 | 삼중 물살 | 해일 | 밀물과 썰물 | 물보라 |
| 대지술사 | 굴러가는 바위 | 돌가죽 | 지진 | 단층 이동 |
| 연금술사 | 산성 약병 | 응급 처방 | 맹독 구름 | 시약 유출 |
| 철벽수호자 | 철퇴 강격 | 방패 결계 | 요새 강림 | 방패 밀기 |
| 별빛악사 | 삼화음 | 행진곡 | 별의 합창 | 경쾌한 박자 |
| 권법가 | 삼연권 | 집중 | 섬광 연타 | 축지 |
| 가시지기 | 가시 부채 | 뒤엉킨 뿌리 | 가시 울타리 | 새싹 걸음 |
| 시간술사 | 시계 바늘 | 시간 정지 | 시간차 폭발 | 되감기 |
| 마탄사 | 마력 탄환 | 난사 | 정밀 포격 | 전투 구르기 |
| 황혼의 예언자 | 쌍월 | 개기월식 | 달의 예언 | 황혼의 장막 |

## 3.0 확장 시스템

- **디아블로식 장비실 (파밍 · +1~+5 강화 · 일괄 분해)**: 엘리트·보스 처치 시 4등급(일반/희귀/영웅/전설) × 4부위(무기 각인/갑옷/반지/성유물) 랜덤 옵션 장비가 드랍되며, 장착 스탯이 모든 런에 실시간 반영됩니다.
- **프로시저럴 Web Audio BGM 엔진 (`work/audio.js`)**: 외부 음원 없이 5개 스테이지별 성당 오르간·합창 패드·아르페지오와 보스전 가속 타악기를 실시간 합성하며, 설정/일시정지 화면에서 BGM·효과음 음량을 개별 조절합니다.
- **고딕 SVG 스킬 아이콘 · 상세 DPS 리포트 · 도감 & 업적(14종)**: 전 직업 모든 스킬과 궁극기의 전용 고딕 벡터 아이콘, 런 종료 시 무기·스킬별 피해량 막대 그래프, 14종 업적 보상(금화·파편·전설 장비)을 제공합니다.

## 조작

- **모바일**에서는 왼쪽을 드래그해 움직이고 오른쪽 아크 버튼으로 공격·기술·회피·**궁극기(ULT)**를 사용하세요. 서바이버즈에서는 수동과 자동을 전환할 수 있습니다.
- **PC**에서는 WASD/방향키로 이동, F(공격), Q/E(스킬), Space(회피), R(물약), **V / Shift(궁극기)**, H(조작법), M(소리), Esc(일시 정지)를 사용합니다.
- **시점**은 Z와 X로 회전하고 C로 되돌립니다. 마우스 휠로 확대하거나 축소할 수 있습니다.

## 서바이버즈 무기 진화

무기를 5레벨까지 키우고 대응 패시브를 얻은 뒤 엘리트가 떨어뜨리는 보물상자를 여세요.

| 기본 무기 (Lv.5) | 대응 패시브 | 진화 무기 (보물상자) | 특징 |
| --- | --- | --- | --- |
| 얼음 창 | 마력 서적 (쿨감) | **만년빙의 창** | 초고속 관통·빙결 연사 |
| 서리 궤도 | 혹한의 모래시계 (지속시간) | **영원의 서리고리** | 6개 결정 영구 고속 공전 |
| 한기의 장막 | 붉은 성배 (체력 재생) | **영혼 포식자** | 처치 시 흡혈 + 영구 위력 누적 |
| 천둥 낙뢰 | 복제의 인장 (투사체 +1) | **폭풍의 심판** | 이중 연쇄 낙뢰 충격파 |
| 빙하 장판 | 인력의 성유물 (자석 범위) | **절대영도** | 플레이어 추적 확장 빙결 지대 |
| 서리 대낫 | 행운의 성표 (치명타·행운) | **심판의 대낫** | 거대 치명타 부메랑 회전낫 |

## 실행 및 테스트

Node.js 22 이상에서 추가 패키지 없이 프로젝트 루트에서 실행합니다.

```sh
node work/build.cjs
node --test work/*.test.cjs
```

브라우저용 JavaScript와 타입 선언은 TypeScript 5.9.3에서 `tsc -p tsconfig.json`으로 검사할 수 있습니다. 검사 시 파일을 생성하지 않습니다.

- PC에서는 `outputs/Frostfall-HD.html`을 브라우저로 열면 인터넷 없이 실행됩니다.
- 빌드하면 설치형 웹 앱용 `site/dist`도 생성됩니다. 같은 신뢰할 수 있는 Wi-Fi에서 테스트할 때는 `node work/serve.cjs`로 서버를 열고 터미널에 표시된 주소를 휴대폰에서 여세요. 테스트가 끝나면 Ctrl+C로 종료하세요.
- 브라우저 데이터를 지우거나 다른 주소로 접속하면 기존 기록이 보이지 않을 수 있습니다.

### 영웅 모델 출처 및 재빌드

원본은 위 표의 [OpenGame Game Character Database](https://opengame.io/gcd)에서 받을 수 있습니다. [OpenGame 이용 조건](https://github.com/opengamehq/game-character-database/blob/main/LICENSE.md)에 따라 완성된 게임의 일부로 배포합니다. 원본이나 가공한 모델·애니메이션 파일을 별도 자료로 재배포하지 마세요.

일반 빌드는 저장소에 있는 `outputs/Frostfall-HD.html`의 내장 데이터를 재사용합니다. 이 파일을 유지한 채 `node work/build.cjs`를 실행하면 됩니다. 배포 시에는 생성된 `site/dist` 전체가 필요합니다.

모델을 다시 가공할 때만 애니메이션 포함 GLB를 직접 받아 `.omx/roster/<영웅 ID>/source.glb`에 저장합니다. 성기사는 이전 버전과 같은 `.omx/paladin/source.glb`를 사용합니다. 원본 식별자와 SHA-256은 `work/hero-sources.json`, 동작 연결은 `work/hero-clips.cjs`에서 확인합니다.

다음은 Blender 4.5와 FFmpeg가 있는 환경에서 서리술사와 바람궁수를 다시 가공하는 예입니다.

```sh
blender -b -t 2 --factory-startup --python-exit-code 1 --python work/prepare-paladin.py -- frost ranger
node work/pack-heroes.cjs frost ranger
node work/build.cjs
node --test work/*.test.cjs
```

영웅별 작업 폴더에 `pack.json`이 있으면 해당 파일이 내장 데이터보다 우선합니다. 원본과 중간 산출물은 Git에 포함하지 않습니다.

## 주요 파일

| 파일 | 역할 |
| --- | --- |
| `work/combat.js` | 두 모드가 함께 쓰는 영웅 능력, 스킬 판정, 전장 경계, 봉인, 회복 샘과 분출구, 저장 기록 |
| `work/actors.js` · `work/sigils.js` | 영웅과 무기 모델, 로비의 영웅 문장 |
| `work/hero-model.js` · `work/hero-gear.js` | 선택한 영웅 로딩, 골격 애니메이션, 무기 부착과 화질 전환 |
| `work/prepare-paladin.py` · `work/pack-heroes.cjs` | 모델 경량화, 동작 샘플링과 게임용 데이터 압축 |
| `work/hero-roster.test.cjs` · `work/paladin.test.cjs` | 내장 모델과 동작, 장비 위치, 캐시와 기존 모델 전환 검사 |
| `work/abbey.js` · `work/render.js` | 5개 전장 3D 배경, 날씨·파티클, 보스·소환수·시간정지 연출 |
| `work/audio.js` | 프로시저럴 다크판타지 Web Audio BGM & 효과음 신시사이저 |
| `work/geometry.js` · `work/gpu.js` · `work/software.js` | 3D 도형과 카메라, WebGL2 바이옴 셰이더 및 CPU 폴백 렌더러 |
| `work/app.js` · `work/index.html` · `work/style.css` | 로비, 장비실, 도감·업적, 설정, DPS 리포트, 모바일 양손 UI |
| `work/build.cjs` · `work/serve.cjs` | 단일 HTML 및 오프라인 PWA 빌드, 로컬 Wi-Fi 테스트 서버 |
| `work/*.test.cjs` | 영웅·모드·전장 230개 조합의 초반 전투, 무한 모드 보상 정산, 궁극기, 장비, 도감, 오디오 자동 테스트 |
