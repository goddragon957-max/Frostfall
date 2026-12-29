'use strict';

const CLASSES = {
  frost: {
    id: 'frost', name: '서리술사', role: '원거리 빙결 · 제어', hidden: false,
    glyph: '❄', color: '#6ae6ff',
    desc: '빙결 폭발과 얼음 가시 연계로 적을 얼려 파쇄하는 대성당의 수호자.',
    hp: 260, speed: 275, power: 1.0, armor: 0, crit: 0.05, cdMult: 1.0, regen: 0, revives: 0,
    startWeapons: ['lance'],
    baseCd: [0.32, 4.8, 5.8, 1.85, 3],
    skills: [
      ['얼음 창', 'F', '창', '얼음 창을 발사합니다. 적중 시 마나가 회복됩니다.'],
      ['서리 폭발', 'Q', '빙결', '주변 적을 얼리고 공격을 끊습니다.'],
      ['얼음 가시', 'E', '가시', '조준한 곳에 거대한 얼음 가시를 솟아오르게 합니다.'],
      ['유령 걸음', 'Space', '회피', '이동 방향으로 빠르게 회피합니다.'],
      ['체력 물약', 'R', '물약', '최대 체력의 45%를 회복합니다.']
    ]
  },
  paladin: {
    id: 'paladin', name: '성기사', role: '근접 광역 · 성광 탱커', hidden: false,
    glyph: '🛡', color: '#ffd866',
    desc: '강인한 갑주와 성광 대검으로 적 무리를 가르고 자가 치유하는 성당 기사.',
    hp: 340, speed: 262, power: 1.12, armor: 0.15, crit: 0.08, cdMult: 1.0, regen: 1.2, revives: 0,
    startWeapons: ['aura'],
    baseCd: [0.36, 4.9, 5.4, 1.9, 3],
    skills: [
      ['성광 베기', 'F', '베기', '전방에 관통하는 황금빛 성광 참격파를 날립니다.'],
      ['심판의 파동', 'Q', '심판', '주변 적에게 성광 충격파를 날리고 체력을 15% 회복합니다.'],
      ['천상의 강타', 'E', '강타', '조준 지점에 성광 기둥을 내리꽂아 빙결·폭발시킵니다.'],
      ['수호 돌진', 'Space', '돌진', '방패로 돌진하며 경로의 적을 밀쳐내고 피해를 줍니다.'],
      ['체력 물약', 'R', '물약', '최대 체력의 45%를 회복합니다.']
    ]
  },
  assassin: {
    id: 'assassin', name: '그림자 암살자', role: '초고속 · 치명타 · 쌍단검', hidden: false,
    glyph: '🗡', color: '#c98aff',
    desc: '3연속 관통 단검과 초고속 그림자 도약으로 치명타를 몰아치는 암살자.',
    hp: 225, speed: 325, power: 1.06, armor: 0.04, crit: 0.24, cdMult: 0.85, regen: 0, revives: 0,
    startWeapons: ['scythe'],
    baseCd: [0.31, 3.8, 4.6, 1.15, 3],
    skills: [
      ['암영 3연단검', 'F', '단검', '부채꼴 3발의 고속 관통 암영 단검을 투척합니다.'],
      ['칼날 선풍', 'Q', '선풍', '주변을 고속 회전 베기하며 2초간 이동 속도가 상승합니다.'],
      ['그림자 습격', 'E', '습격', '조준 지점에 고배율 치명타 암영 폭발을 일으킵니다.'],
      ['그림자 도약', 'Space', '도약', '매우 짧은 쿨타임으로 도약하며 1.5초간 공격력이 증가합니다.'],
      ['체력 물약', 'R', '물약', '최대 체력의 45%를 회복합니다.']
    ]
  },
  pyro: {
    id: 'pyro', name: '화염 대마도사', role: '폭발 화력 · 유성 낙하', hidden: false,
    glyph: '🔥', color: '#ff7a38',
    desc: '폭발성 화염구와 초대형 메테오로 대성당을 불태우는 광역 화력 특화 직업.',
    hp: 245, speed: 272, power: 1.22, armor: 0, crit: 0.10, cdMult: 0.96, regen: 0, revives: 0,
    startWeapons: ['glacier'],
    baseCd: [0.38, 4.4, 5.4, 1.8, 3],
    skills: [
      ['화염구', 'F', '화염', '적중 시 주변에 광역 화염 폭발을 일으키는 화염구를 쏩니다.'],
      ['업화의 고리', 'Q', '업화', '주변 넓은 범위의 적을 불태우고 강하게 밀쳐냅니다.'],
      ['유성 낙하', 'E', '메테오', '조준 지점에 거대한 운석을 떨어뜨려 초광역 폭발을 일으킵니다.'],
      ['화염 점멸', 'Space', '점멸', '빠르게 점멸하며 출발 지점에 화염 폭발을 남깁니다.'],
      ['체력 물약', 'R', '물약', '최대 체력의 45%를 회복합니다.']
    ]
  },
  wraith: {
    id: 'wraith', name: '망령 군주', role: '★ 히든 · 보스 플레이어블', hidden: true,
    unlockHint: '보스 1회 격파 또는 누적 150킬 (비밀: 로비 문장 5연타)',
    glyph: '👑', color: '#ff5248',
    desc: '성당의 최종 보스가 직접 전장에 강림합니다. 3갈래 참격탄과 멸망의 낙인을 구사합니다.',
    hp: 400, speed: 286, power: 1.32, armor: 0.12, crit: 0.14, cdMult: 0.92, regen: 1.0, revives: 0,
    startWeapons: ['storm', 'orbit'],
    baseCd: [0.34, 4.2, 5.0, 1.6, 3],
    skills: [
      ['심연 참격탄', 'F', '참격', '3갈래 부채꼴 흑적 마력탄을 관통 발사합니다.'],
      ['군주의 강타', 'Q', '강타', '대지를 뒤흔드는 거대 붉은 충격파로 주변 적을 제압합니다.'],
      ['멸망의 낙인', 'E', '낙인', '조준 지점과 사방에 5연속 심연 폭발을 일으킵니다.'],
      ['어둠의 도약', 'Space', '도약', '긴 거리를 무적으로 도약합니다.'],
      ['체력 물약', 'R', '물약', '최대 체력의 45%를 회복합니다.']
    ]
  },
  valkyrie: {
    id: 'valkyrie', name: '천상의 발키리', role: '★ 히든 · 6익 천상 수호자', hidden: true,
    unlockHint: '무기 진화 1회 또는 누적 금화 300G (비밀: 잠긴 카드 7연타)',
    glyph: '🕊', color: '#fff0a8',
    desc: '여섯 빛의 날개와 기본 부활 1회를 지닌 초희귀 히든 직업. 천벌의 창비로 전장을 정화합니다.',
    hp: 320, speed: 335, power: 1.28, armor: 0.14, crit: 0.20, cdMult: 0.85, regen: 3.0, revives: 1,
    startWeapons: ['lance', 'orbit'],
    baseCd: [0.26, 4.2, 4.8, 1.35, 3],
    skills: [
      ['천상의 빛창', 'F', '빛창', '초고속 관통 황금 빛창 2발을 동시에 발사합니다.'],
      ['성광 심판', 'Q', '심판', '초대형 천상 파동으로 적을 얼리고 체력을 20% 회복합니다.'],
      ['천벌의 창비', 'E', '천벌', '조준 지점 주변에 3연속 천벌 낙뢰와 빛창 폭발을 내립니다.'],
      ['비상 돌진', 'Space', '비상', '빛의 날개를 펼치며 장거리 무적 비행을 합니다.'],
      ['체력 물약', 'R', '물약', '최대 체력의 45%를 회복합니다.']
    ]
  },
  ranger: adventurer({
    id: 'ranger', name: '바람궁수', role: '장거리 관통 · 기동', glyph: '➶', color: '#77e8a6',
    desc: '먼 거리에서 바람을 가르며 사격합니다. 돌풍으로 적을 밀어내고 길게 화살비를 내립니다.',
    hp: 235, speed: 322, crit: .18, startWeapons: ['lance'], baseCd: [.31, 4.3, 5.4, 1.4, 3],
    shot: { type: 'light', speed: 1410, range: 795, damage: 37, pierce: 3, r: 27, critMult: 2.25 },
    pulse: { r: 205, damage: 78, stun: .65, kb: 52 }, radius: 107, dashSpeed: 1290,
    skills: [
      ['바람 화살', '강궁', '최대 네 적을 꿰뚫는 장거리 화살을 쏩니다.'],
      ['돌풍', '돌풍', '주변을 밀어내고 2.5초 동안 이동 속도가 빨라집니다.'],
      ['쏟아지는 화살', '화살비', '조준 지점을 따라 세 차례 화살비가 전진합니다.'],
      ['바람 타기', '활공', '멀리 미끄러지며 다음 화살을 즉시 준비합니다.']
    ]
  }),
  stormcaller: adventurer({
    id: 'stormcaller', name: '뇌전술사', role: '다중 표적 · 연쇄 낙뢰', glyph: 'ϟ', color: '#8c9aff',
    desc: '적들을 벼락으로 묶습니다. 혼자 남은 강적에게는 세 차례 낙뢰를 집중합니다.',
    hp: 240, speed: 278, power: 1.08, startWeapons: ['storm'], baseCd: [.37, 5.2, 5.6, 1.8, 3],
    shot: { type: 'light', speed: 1060, range: 605, damage: 31, splash: 114, freeze: .18 },
    pulse: { r: 240, damage: 68, stun: .8, kb: 12 }, radius: 123,
    skills: [
      ['뇌광탄', '전격', '번개를 쏘아 적을 잠시 멈추고 주변에 피해를 줍니다.'],
      ['번개 그물', '연쇄', '충격파와 함께 가까운 적 네 명에게 벼락을 내립니다.'],
      ['낙뢰탑', '낙뢰', '지정한 위치에 전기장을 터뜨리고 벼락 세 줄기를 떨어뜨립니다.'],
      ['전류 이동', '전류', '출발 지점에 벼락을 남기고 돌진합니다.']
    ]
  }),
  reaper: adventurer({
    id: 'reaper', name: '영혼수확자', role: '흡혈 · 끌어당기기', glyph: '☽', color: '#bb8aff',
    desc: '적을 한곳에 모으고 돌아오는 낫으로 베어냅니다. 수확의 파동에 맞은 적마다 체력을 얻습니다.',
    hp: 275, speed: 290, crit: .13, armor: .05, startWeapons: ['scythe'], baseCd: [.48, 5.0, 5.4, 1.7, 3],
    shot: { type: 'scythe', speed: 610, range: 1020, damage: 37, r: 45, boomerang: true, kb: 8 },
    pulse: { r: 246, damage: 112, stun: .95, kb: -24 }, radius: 179,
    skills: [
      ['귀환의 낫', '귀환낫', '던진 낫이 적을 관통하고 되돌아옵니다.'],
      ['영혼 수확', '수확', '적을 당기고 한 명당 체력을 7씩 최대 42 회복합니다.'],
      ['저승문', '저승문', '목표 근처의 적을 끌어모은 뒤 폭발시킵니다.'],
      ['망자의 길', '영체', '유령이 되어 긴 거리를 돌진합니다.']
    ], dashSpeed: 1300
  }),
  berserker: adventurer({
    id: 'berserker', name: '광전사', role: '근접 난전 · 분노', glyph: '⚔', color: '#ff684e',
    desc: '남은 체력이 적을수록 모든 공격이 강해집니다. 포효와 연속 도끼질로 전열을 돌파합니다.',
    hp: 360, speed: 288, armor: .08, crit: .12, startWeapons: ['orbit'], baseCd: [.42, 5.8, 4.6, 1.75, 3],
    shot: { type: 'holy', speed: 670, range: 305, damage: 59, pierce: 7, r: 69, kb: 18 },
    pulse: { r: 196, damage: 95, stun: .52, kb: 25 }, radius: 154,
    skills: [
      ['핏빛 가르기', '참격', '짧고 넓은 도끼 참격으로 무리를 베어냅니다.'],
      ['전장의 포효', '포효', '주변을 공격하고 3초간 공격력이 35% 오릅니다.'],
      ['대지 쪼개기', '균열', '목표와 양쪽에 도끼를 내려찍어 가로로 큰 균열을 냅니다.'],
      ['쇄도', '쇄도', '경로의 적을 들이받아 밀쳐냅니다.']
    ]
  }),
  tide: adventurer({
    id: 'tide', name: '파도술사', role: '삼지창 · 밀어내기', glyph: '♆', color: '#53ddff',
    desc: '세 갈래 물살과 거센 해일로 적을 밀어냅니다. 썰물과 밀물이 차례로 적진을 덮칩니다.',
    hp: 275, speed: 285, regen: 1.1, startWeapons: ['glacier'], baseCd: [.39, 4.9, 5.8, 1.6, 3],
    shot: { type: 'ice', count: 3, spread: .27, speed: 780, range: 505, damage: 20, kb: 18, r: 31 },
    pulse: { r: 263, damage: 98, stun: 1.25, kb: 64 }, radius: 164,
    skills: [
      ['삼중 물살', '물살', '밀쳐내는 물살을 세 갈래로 쏩니다.'],
      ['해일', '해일', '넓은 파도가 주변 적을 멀리 밀어냅니다.'],
      ['밀물과 썰물', '파도', '목표 지점에서 파도가 두 차례 퍼져 나갑니다.'],
      ['물보라', '물보라', '이동하며 출발 지점에 작은 파동을 남깁니다.']
    ]
  }),
  geomancer: adventurer({
    id: 'geomancer', name: '대지술사', role: '중갑 · 지진', glyph: '◆', color: '#e1ae69',
    desc: '거대한 바위와 여진으로 한 지점을 장악합니다. 두꺼운 갑옷과 돌가죽으로 공격을 버팁니다.',
    hp: 330, speed: 239, armor: .2, startWeapons: ['glacier'], baseCd: [.53, 5.9, 6.3, 2.2, 3],
    shot: { type: 'pyro', speed: 570, range: 482, damage: 61, splash: 136, r: 47, kb: 28 },
    pulse: { r: 225, damage: 126, stun: 1.6, kb: 12 }, radius: 175, dashSpeed: 880,
    skills: [
      ['굴러가는 바위', '바위', '느린 바위를 쏘아 충돌 지점 주변까지 공격합니다.'],
      ['돌가죽', '돌갑옷', '적을 기절시키고 1.4초간 피해를 막습니다.'],
      ['지진', '지진', '같은 위치에 세 번의 지진을 일으킵니다.'],
      ['단층 이동', '단층', '짧게 구르며 뒤에 지연 폭발을 남깁니다.']
    ]
  }),
  alchemist: adventurer({
    id: 'alchemist', name: '연금술사', role: '독성 지대 · 회복', glyph: '⚗', color: '#b9ee60',
    desc: '독성 약병으로 적의 길목을 막습니다. 응급 처방으로 피해를 회복하며 전장을 누빕니다.',
    hp: 255, speed: 295, regen: 1.6, startWeapons: ['aura'], baseCd: [.45, 6.5, 5.8, 1.9, 3],
    shot: { type: 'pyro', count: 2, spread: .16, speed: 740, range: 515, damage: 22, splash: 106 },
    pulse: { r: 177, damage: 69, stun: .6, kb: 20 }, radius: 150,
    skills: [
      ['산성 약병', '약병', '두 병의 산성 시약을 동시에 던져 폭발시킵니다.'],
      ['응급 처방', '처방', '주변을 공격하고 최대 체력의 18%를 회복합니다.'],
      ['맹독 구름', '맹독', '약병이 깨진 위치에 5초간 독성 장판을 남깁니다.'],
      ['시약 유출', '유출', '출발 지점에 2초간 작은 독성 장판을 남깁니다.']
    ]
  }),
  sentinel: adventurer({
    id: 'sentinel', name: '철벽수호자', role: '방패 · 탄막 제거', glyph: '⛨', color: '#9fbede',
    desc: '방패로 적의 탄막을 없애고 철퇴로 반격합니다. 높은 방어력 덕분에 근접전에 강합니다.',
    hp: 375, speed: 246, armor: .22, startWeapons: ['orbit'], baseCd: [.4, 5.6, 4.8, 2.0, 3],
    shot: { type: 'holy', speed: 650, range: 348, damage: 43, r: 56, pierce: 4, freeze: .35, kb: 21 },
    pulse: { r: 250, damage: 82, stun: 1.2, kb: 40 }, radius: 144, dashSpeed: 955,
    skills: [
      ['철퇴 강격', '철퇴', '근처 적을 멈추는 철퇴 충격파를 발사합니다.'],
      ['방패 결계', '결계', '주변 적을 밀어내고 범위 안의 적 탄환을 제거합니다.'],
      ['요새 강림', '요새', '대상을 강타하고 1초간 받는 피해를 무시합니다.'],
      ['방패 밀기', '밀기', '방패로 적을 밀어내며 전진합니다.']
    ]
  }),
  bard: adventurer({
    id: 'bard', name: '별빛악사', role: '회복 · 가속', glyph: '♫', color: '#ff97d7',
    desc: '세 음의 화음으로 적을 공격합니다. 별빛을 연주해 기력을 회복하고 빠르게 이동합니다.',
    hp: 241, speed: 302, regen: 2.1, startWeapons: ['aura'], baseCd: [.35, 5.1, 5.4, 1.5, 3],
    shot: { type: 'light', count: 3, spread: .36, speed: 860, range: 577, damage: 19, pierce: 1 },
    pulse: { r: 222, damage: 91, stun: 1, kb: 15 }, radius: 135,
    skills: [
      ['삼화음', '화음', '세 음을 넓게 펼쳐 관통 공격합니다.'],
      ['행진곡', '행진곡', '주변을 공격하고 체력 10%를 회복하며 3초간 가속합니다.'],
      ['별의 합창', '합창', '목표와 자신의 위치에서 동시에 별빛을 폭발시킵니다.'],
      ['경쾌한 박자', '박자', '회피할 때 행진곡 대기시간을 1초 줄입니다.']
    ]
  }),
  monk: adventurer({
    id: 'monk', name: '권법가', role: '속공 · 연계', glyph: '✊', color: '#ffb856',
    desc: '빠른 주먹으로 적의 품을 파고듭니다. 근접 공격 세 번마다 강력한 관통 권풍을 날립니다.',
    hp: 290, speed: 318, crit: .15, armor: .08, startWeapons: ['aura'], baseCd: [.2, 4.1, 4.5, 1.1, 3],
    shot: { type: 'holy', speed: 875, range: 234, damage: 25, r: 48, kb: 6 },
    pulse: { r: 161, damage: 125, stun: 1.8, kb: 10 }, radius: 121, dashSpeed: 935,
    skills: [
      ['삼연권', '연권', '세 번째 공격은 두 배 피해를 주며 적을 관통합니다.'],
      ['집중', '집중', '가까운 적을 멈추고 다음 공격을 강화 권풍으로 준비합니다.'],
      ['섬광 연타', '연타', '목표 지점에 네 번의 빠른 타격을 가합니다.'],
      ['축지', '축지', '짧게 파고들며 기본 공격 대기시간을 초기화합니다.']
    ]
  }),
  druid: adventurer({
    id: 'druid', name: '가시지기', role: '속박 · 재생', glyph: '♧', color: '#4ed396',
    desc: '뿌리로 적의 발을 묶고 가시 덤불을 키웁니다. 전투 중에도 체력이 꾸준히 회복됩니다.',
    hp: 269, speed: 271, regen: 3, startWeapons: ['glacier'], baseCd: [.44, 5.8, 5.4, 1.85, 3],
    shot: { type: 'dagger', count: 5, spread: .2, speed: 840, range: 441, damage: 15, kb: 5 },
    pulse: { r: 248, damage: 86, stun: 2.7, kb: 0 }, radius: 124,
    skills: [
      ['가시 부채', '가시', '다섯 갈래 가시를 흩뿌립니다.'],
      ['뒤엉킨 뿌리', '속박', '주변 적을 2.7초간 묶어 움직이지 못하게 합니다.'],
      ['가시 울타리', '울타리', '세 곳에 덤불을 피워 3초간 연속 피해를 줍니다.'],
      ['새싹 걸음', '새싹', '회피하면서 체력을 6 회복합니다.']
    ]
  }),
  chronist: adventurer({
    id: 'chronist', name: '시간술사', role: '시간 정지 · 재사용', glyph: '⌛', color: '#77f0de',
    desc: '적의 시간을 멈추고 이미 쓴 기술을 빠르게 되돌립니다. 같은 지점에 시차를 두고 폭발을 일으킵니다.',
    hp: 225, speed: 280, cdMult: .86, startWeapons: ['orbit'], baseCd: [.39, 6.8, 5.2, 1.85, 3],
    shot: { type: 'ice', speed: 755, range: 553, damage: 35, pierce: 2, freeze: .48, kb: 4 },
    pulse: { r: 257, damage: 66, stun: 3, kb: 0 }, radius: 158,
    skills: [
      ['시계 바늘', '바늘', '적의 시간을 잠시 멈추는 관통 바늘을 쏩니다.'],
      ['시간 정지', '정지', '주변 적을 3초간 멈추고 E 대기시간을 2초 줄입니다.'],
      ['시간차 폭발', '시차', '첫 폭발 1초 뒤 같은 곳에서 더 강하게 폭발합니다.'],
      ['되감기', '복원', '회피할 때 Q와 E 대기시간을 각각 0.6초 줄입니다.']
    ]
  }),
  gunslinger: adventurer({
    id: 'gunslinger', name: '마탄사', role: '연사 · 단일 화력', glyph: '⌖', color: '#ffa277',
    desc: '빠른 탄속으로 멀리 있는 적을 저격합니다. 사방으로 탄막을 퍼부어 포위를 뚫습니다.',
    hp: 235, speed: 312, crit: .21, startWeapons: ['storm'], baseCd: [.18, 4.5, 4.4, 1.45, 3],
    shot: { type: 'dagger', speed: 1590, range: 707, damage: 23, r: 26, critMult: 2.35 },
    pulse: { r: 163, damage: 69, stun: .35, kb: 25 }, radius: 108, dashSpeed: 1170,
    skills: [
      ['마력 탄환', '연사', '높은 치명타 배율을 가진 마탄을 빠르게 발사합니다.'],
      ['난사', '난사', '근처 적을 밀어내며 사방으로 관통탄 열두 발을 쏩니다.'],
      ['정밀 포격', '포격', '좁은 지역을 즉시 조준하여 강한 피해를 줍니다.'],
      ['전투 구르기', '구르기', '회피한 뒤 1초간 공격력이 35% 오릅니다.']
    ]
  }),
  oracle: adventurer({
    id: 'oracle', name: '황혼의 예언자', role: '달빛 · 부활', glyph: '☯', color: '#d99dff',
    desc: '초승달과 보름달의 힘을 엮어 싸웁니다. 쓰러져도 한 번은 다시 일어납니다.',
    hp: 219, speed: 275, revives: 1, startWeapons: ['scythe'], baseCd: [.48, 5.4, 6.5, 1.9, 3],
    shot: { type: 'scythe', count: 2, spread: .32, speed: 535, range: 841, damage: 24, r: 38, boomerang: true },
    pulse: { r: 227, damage: 80, stun: 1.4, kb: 12 }, radius: 165,
    skills: [
      ['쌍월', '쌍월', '두 개의 초승달을 던져 되돌아오게 합니다.'],
      ['개기월식', '월식', '주변 적을 멈추고 가까운 적 둘에게 별빛을 내립니다.'],
      ['달의 예언', '예언', '폭발을 일으킨 뒤 주변 적 세 명에게 추가 낙인을 새깁니다.'],
      ['황혼의 장막', '장막', '회피할 때 무적 시간이 0.8초까지 늘어납니다.']
    ]
  }),
  necro: adventurer({
    id: 'necro', name: '사령술사', role: '소환 군단 · 저주 · 폭파', glyph: '☠', color: '#46f5bc',
    desc: '최대 4체의 해골 망령 소환수가 자율 추적 전투를 펼치며, Q로 망령을 폭파해 전장을 휩씁니다.',
    hp: 265, speed: 282, power: 1.08, regen: 0.8, startWeapons: ['aura'], baseCd: [.36, 4.8, 5.2, 1.7, 3],
    shot: { type: 'abyss', speed: 880, range: 600, damage: 32, pierce: 2, r: 34, kb: 9 },
    pulse: { r: 235, damage: 96, stun: .85, kb: 24 }, radius: 158, dashSpeed: 1120,
    skills: [
      ['영혼 화살', '영혼', '적을 관통하는 녹색 영혼 화살을 발사하고 망령을 부립니다.'],
      ['망자 폭발', '폭발', '소환된 해골 망령을 자폭시켜 광역 피해를 주고 즉시 2체를 재소환합니다.'],
      ['저주의 영역', '저주', '조준 지점에 5초간 지속되는 저주 장판을 깔아 적을 약화·소멸시킵니다.'],
      ['영혼 도약', '도약', '영체로 빠르게 도약하며 출발 지점에 해골 망령 1체를 소환합니다.']
    ]
  }),
  stormranger: adventurer({
    id: 'stormranger', name: '천둥 궁수', role: '3D 장궁 · 관통 뇌전 연사', glyph: '⚡', color: '#64e2ff',
    desc: '번개 장궁으로 초고속 관통 뇌전 화살을 퍼붓고, 번개 화살비와 후방 도약 사격으로 전장을 지배합니다.',
    hp: 245, speed: 328, power: 1.12, crit: .22, cdMult: .92, startWeapons: ['storm'], baseCd: [.26, 4.4, 4.9, 1.35, 3],
    shot: { type: 'light', count: 2, spread: .11, speed: 1480, range: 810, damage: 28, pierce: 3, r: 28, critMult: 2.25 },
    pulse: { r: 225, damage: 84, stun: .9, kb: 44 }, radius: 132, dashSpeed: 1320,
    skills: [
      ['천둥 화살', '뇌궁', '초고속 관통 번개 화살 2발을 동시에 발사합니다.'],
      ['충격 화살', '충격', '전격 파동으로 적을 밀치고 가장 가까운 3명에게 낙뢰를 꽂습니다.'],
      ['번개 화살비', '뇌우', '조준 지점에 4연속 천둥 화살비와 낙뢰를 쏟아붓습니다.'],
      ['후방 도약 사격', '도약사격', '빠르게 회피하며 전방 적에게 관통 번개 화살 3발을 응사합니다.']
    ]
  }),
  chrono: adventurer({
    id: 'chrono', name: '시간의 대현자', role: '★ 히든 3 · 전체 시간 정지', hidden: true,
    unlockHint: '스테이지 3(용암 성소) 클리어 또는 누적 500킬 (비밀: 직업 설명창 9연타)',
    glyph: '⏳', color: '#ffd978',
    desc: '등 뒤 황금 천체 룬 고리와 시계 지팡이를 다루는 초희귀 히든 직업. 궁극기로 5초간 전장의 시간을 멈춥니다.',
    hp: 295, speed: 306, power: 1.26, armor: .10, crit: .18, cdMult: .82, regen: 1.5, revives: 1,
    startWeapons: ['orbit', 'storm'], baseCd: [.30, 5.2, 4.8, 1.5, 3],
    shot: { type: 'ice', count: 2, spread: .14, speed: 1020, range: 680, damage: 34, pierce: 3, freeze: .55, r: 34 },
    pulse: { r: 285, damage: 112, stun: 3.2, kb: 8 }, radius: 175, dashSpeed: 1220,
    skills: [
      ['시간 왜곡 탄', '왜곡', '적을 둔화·빙결시키는 쌍둥이 시간 왜곡 탄을 관통 발사합니다.'],
      ['시공간 정지', '정지', '주변 적을 3.2초간 완전 정지시키고 E 쿨타임을 2.2초 되감습니다.'],
      ['중력 붕괴', '붕괴', '적을 중심으로 끌어모아 2연속 시공간 붕괴 폭발을 일으킵니다.'],
      ['시간 역행', '역행', '시간을 되돌려 긴 무적 도약과 함께 체력을 12% 복구합니다.']
    ]
  })
};

const ULTIMATES = {
  frost: { name: '절대빙하 폭풍', desc: '초대형 절대빙하 폭풍과 6연속 얼음 가시로 전장을 얼려 파쇄합니다.' },
  paladin: { name: '천상의 심판검', desc: '거대 성광 십자 기둥을 강림시키고 체력 40% 회복·3초 무적을 얻습니다.' },
  assassin: { name: '천본영 난무', desc: '18발의 치명 암영 단검을 사방에 난사하고 4초간 암살 치명타 상태가 됩니다.' },
  pyro: { name: '종말의 유성우', desc: '7발의 거대 운석을 전장에 떨어뜨리고 용암 지대를 남깁니다.' },
  wraith: { name: '심연의 대재앙', desc: '16갈래 심연 참격파와 6연속 멸망의 낙인으로 전장을 초토화하고 체력을 흡수합니다.' },
  valkyrie: { name: '세라핌 승천', desc: '8줄기 천벌의 빛창과 천상 정화 파동으로 전장을 휩쓸고 체력 35%를 회복합니다.' },
  necro: { name: '망자 군단 대소환', desc: '강화된 해골 망령 4체를 즉시 소환하고 광역 영혼 폭발과 체력 25% 회복을 발동합니다.' },
  stormranger: { name: '뇌신의 일격', desc: '24발의 관통 뇌전 화살과 8연쇄 천둥 낙뢰로 전장을 강타합니다.' },
  chrono: { name: '영원의 시간 정지', desc: '5초 동안 모든 적·보스·탄막·함정의 시간을 완전히 정지시키고 종료 시 시간 메아리 폭발을 일으킵니다.' },
  chronist: { name: '시간의 봉인', desc: '5초 동안 전장의 시간을 정지시키고 모든 기술의 재사용 대기시간을 초기화합니다.' },
  ranger: { name: '폭풍의 화살비', desc: '전방과 주변을 뒤덮는 폭풍 화살비 5연타와 고속 이동 버프를 발동합니다.' },
  stormcaller: { name: '천둥의 옥좌', desc: '주변 모든 적에게 9연쇄 대낙뢰 폭풍을 내리꽂습니다.' },
  reaper: { name: '사신의 대수확', desc: '적들을 끌어모아 8개의 회전 대낫을 방출하고 체력을 30% 흡수합니다.' },
  berserker: { name: '광란의 도륙', desc: '거대한 분노의 충격파와 5초간 공격력 65% 폭주 상태를 발동합니다.' },
  tide: { name: '심해의 대쓰나미', desc: '전장을 덮치는 초대형 3연속 해일과 빙결 파동을 일으킵니다.' },
  geomancer: { name: '대지 붕괴', desc: '5연속 지진 균열을 일으키고 3.5초간 금강불괴 무적 상태가 됩니다.' },
  alchemist: { name: '현자의 역병', desc: '전장에 6개의 거대 맹독 구름을 살포하고 체력을 40% 회복합니다.' },
  sentinel: { name: '불멸의 요새', desc: '모든 적 탄막을 소멸시키고 초대형 성벽 충격파와 4초 무적을 발동합니다.' },
  bard: { name: '별빛 교향곡', desc: '별빛 광역 폭발과 체력 35% 회복·5초간 고속 행진곡 버프를 연주합니다.' },
  monk: { name: '백열 나한권', desc: '12발의 관통 황금 권풍과 기절 충격파를 전방위로 방출합니다.' },
  druid: { name: '세계수의 분노', desc: '모든 주변 적을 4초간 속박하고 5개의 가시 숲과 체력 35% 재생을 피웁니다.' },
  gunslinger: { name: '황혼의 탄막', desc: '24발의 고배율 치명 마탄을 전방위로 난사하고 4초간 화력을 폭증시킵니다.' },
  oracle: { name: '월식의 대심판', desc: '8개의 회전 월광 낫과 6줄기 천체 낙뢰를 동시에 강림시킵니다.' }
};

// Keep each adventurer's numbers and controls together, sharing the potion and input bindings.
function adventurer(spec) {
  const skills = spec.skills.map(([name, short, description], i) =>
    [name, ['F', 'Q', 'E', 'Space'][i], short, description]);
  skills.push(['체력 물약', 'R', '물약', '최대 체력의 45%를 회복합니다.']);
  return { hidden: false, power: 1, armor: 0, crit: .08, cdMult: 1, regen: 0, revives: 0, ...spec, skills };
}

const CLASS_IDS = Object.keys(CLASSES);
const BASE_UNLOCKED = CLASS_IDS.filter(id => !CLASSES[id].hidden);

const CLASSIC_BOUNDARY = [
  [245, 675], [332, 504], [472, 409], [735, 313], [1080, 240], [1330, 253],
  [1710, 382], [1855, 456], [1855, 612], [1718, 833], [1495, 1160],
  [600, 1160], [405, 1111], [245, 995]
];

// 1.85x scale in X & Y (~3.42x playable courtyard area!) centered on the Rose Altar (1050, 700).
const GRAND_BOUNDARY = CLASSIC_BOUNDARY.map(([x, y]) => [
  Math.round(1050 + (x - 1050) * 1.85),
  Math.round(700 + (y - 700) * 1.85)
]);

// Realm coordinates use the same isometric ground units as the original arena.
const REALMS = {
  abbey: {
    name:'잿빛 대성당', short:'대성당', stage:1, scale:1.85, bossType:'boss', bossName:'망령 군주',
    hint:'스테이지 1 · 빗물 반사 석판 · 보스: 망령 군주', boundary:GRAND_BOUNDARY
  },
  crypt: {
    name:'빙결의 지하 납골당', short:'납골당', stage:2, scale:2.35, bossType:'lich', bossName:'서리 여제',
    hint:'스테이지 2 · 빙판 반사 & 냉기 간헐천 · 보스: 서리 여제',
    boundary:Array.from({length:16},(_,i)=>{
      const a=i*Math.PI/8;
      return [Math.round(1050+1880*Math.cos(a)),Math.round(700+1020*Math.sin(a))];
    }),
    seals:[[-120,700],[1050,-40],[2220,700]],
    sites:[[1050,310],[1050,1090],[220,380],[1880,380],[220,1020],[1880,1020]]
  },
  sanctum: {
    name:'심연의 용암 성소', short:'용암 성소', stage:3, scale:2.55, bossType:'overlord', bossName:'심연의 대군주',
    hint:'스테이지 3 · 균열 용암 & 용암 고리 · 보스: 심연의 대군주',
    boundary:[[-980,40],[-420,-420],[2520,-420],[3080,40],[3080,1360],[2520,1820],[-420,1820],[-980,1360]],
    seals:[[-320,700],[1050,-110],[2420,700]],
    sites:[[1050,250],[1050,1150],[120,300],[1980,300],[120,1100],[1980,1100]]
  },
  grove: {
    name:'달빛 수림', short:'수림', stage:4, scale:2.3, bossType:'boss', bossName:'망령 군주',
    hint:'외전 · 청록색 샘에서 체력과 마나 회복',
    boundary:Array.from({length:18},(_,i)=>{
      const a=i*Math.PI/9;
      return [Math.round(1050+1852*Math.cos(a)),Math.round(700+993*Math.sin(a))];
    }),
    seals:[[-100,1090],[1000,-15],[2320,940]],
    sites:[[615,730],[1450,820],[1050,240],[-120,580],[2070,390],[1060,1400]]
  },
  forge: {
    name:'잿불 용광로', short:'용광로', stage:5, scale:2.55, bossType:'overlord', bossName:'심연의 대군주',
    hint:'외전 · 붉은 분출구는 적과 아군 모두에게 피해',
    boundary:[[-1000,10],[-480,-427],[2580,-427],[3100,10],[3100,1390],[2580,1827],[-480,1827],[-1000,1390]],
    seals:[[-370,230],[2420,170],[1130,1450]],
    sites:[[635,550],[1440,810],[1050,100],[1030,1260],[80,940],[1940,340],[-390,1130],[2530,1190]]
  }
};

// Diablo-style Equipment System (4 Rarities × 4 Slots + Random Affixes + Enhancement + Salvage)
const GEAR_SLOTS = {
  weapon: { id: 'weapon', name: '무기 각인', glyph: '⚔' },
  armor: { id: 'armor', name: '갑옷', glyph: '🛡' },
  ring: { id: 'ring', name: '반지', glyph: '💍' },
  relic: { id: 'relic', name: '성유물', glyph: '✦' }
};
const GEAR_SLOT_IDS = Object.keys(GEAR_SLOTS);
const RARITIES = {
  common: { id: 'common', name: '일반', color: '#bfc8cf', statCount: 1, mult: 1.0, salvageGold: 15, salvageShards: 1, rank: 0 },
  rare: { id: 'rare', name: '희귀', color: '#5cc8ff', statCount: 2, mult: 1.35, salvageGold: 35, salvageShards: 2, rank: 1 },
  epic: { id: 'epic', name: '영웅', color: '#c98aff', statCount: 3, mult: 1.75, salvageGold: 80, salvageShards: 5, rank: 2 },
  legendary: { id: 'legendary', name: '전설', color: '#ffbe48', statCount: 4, mult: 2.3, salvageGold: 180, salvageShards: 12, rank: 3 }
};
const RARITY_IDS = ['common', 'rare', 'epic', 'legendary'];
const GEAR_AFFIXES = [
  { id: 'powerPct', label: '공격력', unit: '%', min: 5, max: 12 },
  { id: 'critPct', label: '치명타 확률', unit: '%', min: 3, max: 8 },
  { id: 'critDmgPct', label: '치명타 피해', unit: '%', min: 10, max: 24 },
  { id: 'cdPct', label: '쿨타임 감소', unit: '%', min: 3, max: 8 },
  { id: 'lifesteal', label: '적중 흡혈', unit: '', min: 1, max: 3 },
  { id: 'maxHp', label: '최대 체력', unit: '', min: 18, max: 44 },
  { id: 'speedPct', label: '이동 속도', unit: '%', min: 3, max: 8 },
  { id: 'bossDmgPct', label: '보스 피해', unit: '%', min: 8, max: 20 },
  { id: 'projBonus', label: '투사체', unit: '', min: 1, max: 1, legendaryOnly: true }
];
const GEAR_PREFIXES = {
  common: ['낡은', '잿빛', '무쇠', '서릿발'],
  rare: ['예리한', '청빙의', '수호자의', '폭풍의'],
  epic: ['심연의', '성좌의', '불멸의', '빙결 군주의'],
  legendary: ['태초의', '절대영도의', '대천사의', '시간 지배자의']
};
const GEAR_NOUNS = {
  weapon: ['각인석', '룬날', '서리 보주', '심판의 인장'],
  armor: ['성당 흉갑', '빙철 외투', '흑요석 갑주', '천상 망토'],
  ring: ['서약의 반지', '영혼 가락지', '천둥 고리', '별빛 인장'],
  relic: ['고대 성배', '얼음 심장', '용암 핵', '시간의 모래']
};

let gearSeq = 1;
function generateGear(opts = {}) {
  const rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
  const slot = opts.slot && GEAR_SLOTS[opts.slot] ? opts.slot : GEAR_SLOT_IDS[Math.floor(rng() * GEAR_SLOT_IDS.length)];
  let rarity = opts.rarity && RARITIES[opts.rarity] ? opts.rarity : null;
  if (!rarity) {
    const r = rng();
    const boost = opts.boss ? 0.35 : opts.elite ? 0.14 : 0;
    rarity = r + boost > 0.95 ? 'legendary' : r + boost > 0.72 ? 'epic' : r + boost > 0.38 ? 'rare' : 'common';
  }
  const rDef = RARITIES[rarity];
  const pool = GEAR_AFFIXES.filter(a => !a.legendaryOnly || rarity === 'legendary');
  const stats = {};
  const used = new Set();
  // Guarantee legendary projBonus occasionally or strong primary stat
  const count = rDef.statCount;
  for (let i = 0; i < count && used.size < pool.length; i++) {
    const avail = pool.filter(a => !used.has(a.id));
    const pick = avail[Math.floor(rng() * avail.length)];
    used.add(pick.id);
    if (pick.id === 'projBonus') {
      stats.projBonus = 1;
    } else {
      const raw = pick.min + rng() * (pick.max - pick.min);
      stats[pick.id] = Math.max(1, Math.round(raw * rDef.mult));
    }
  }
  const prefList = GEAR_PREFIXES[rarity];
  const nounList = GEAR_NOUNS[slot];
  const name = prefList[Math.floor(rng() * prefList.length)] + ' ' + nounList[Math.floor(rng() * nounList.length)];
  return {
    uid: 'g_' + Date.now().toString(36) + '_' + (gearSeq++).toString(36) + '_' + Math.floor(rng() * 9999),
    slot, rarity, name, plus: 0, stats
  };
}

function gearUpgradeCost(item) {
  const rDef = RARITIES[item?.rarity] || RARITIES.common;
  const next = (item?.plus || 0) + 1;
  return {
    gold: Math.round((40 + rDef.rank * 45) * next),
    shards: Math.max(1, (rDef.rank + 1) * next)
  };
}

function effectiveGearStats(item) {
  const out = {};
  if (!item || !item.stats) return out;
  const mult = 1 + (item.plus || 0) * 0.15;
  for (const [k, v] of Object.entries(item.stats)) {
    out[k] = k === 'projBonus' ? v : Math.max(1, Math.round(v * mult));
  }
  return out;
}

function getGearBonuses(meta) {
  const sum = { powerPct: 0, critPct: 0, critDmgPct: 0, cdPct: 0, lifesteal: 0, maxHp: 0, speedPct: 0, bossDmgPct: 0, projBonus: 0 };
  if (!meta || !meta.equipped || !Array.isArray(meta.gear)) return sum;
  for (const slot of GEAR_SLOT_IDS) {
    const uid = meta.equipped[slot];
    if (!uid) continue;
    const item = meta.gear.find(x => x.uid === uid);
    if (!item) continue;
    const eff = effectiveGearStats(item);
    for (const k of Object.keys(sum)) sum[k] += eff[k] || 0;
  }
  return sum;
}

function equipGear(meta, uid) {
  if (!meta || !Array.isArray(meta.gear)) return false;
  const item = meta.gear.find(x => x.uid === uid);
  if (!item || !GEAR_SLOTS[item.slot]) return false;
  meta.equipped = meta.equipped || { weapon: null, armor: null, ring: null, relic: null };
  meta.equipped[item.slot] = item.uid;
  return true;
}

function unequipGear(meta, slot) {
  if (!meta || !meta.equipped || !GEAR_SLOTS[slot]) return false;
  if (!meta.equipped[slot]) return false;
  meta.equipped[slot] = null;
  return true;
}

function upgradeGear(meta, uid) {
  if (!meta || !Array.isArray(meta.gear)) return { ok: false, reason: 'missing' };
  const item = meta.gear.find(x => x.uid === uid);
  if (!item) return { ok: false, reason: 'missing' };
  if ((item.plus || 0) >= 5) return { ok: false, reason: 'max' };
  const cost = gearUpgradeCost(item);
  if ((meta.gold || 0) < cost.gold) return { ok: false, reason: 'gold', cost };
  if ((meta.shards || 0) < cost.shards) return { ok: false, reason: 'shards', cost };
  meta.gold -= cost.gold;
  meta.shards -= cost.shards;
  item.plus = (item.plus || 0) + 1;
  meta.maxGearPlus = Math.max(meta.maxGearPlus || 0, item.plus);
  return { ok: true, plus: item.plus, cost };
}

function salvageGear(meta, uid) {
  if (!meta || !Array.isArray(meta.gear)) return { ok: false };
  const idx = meta.gear.findIndex(x => x.uid === uid);
  if (idx < 0) return { ok: false };
  const item = meta.gear[idx];
  const equippedIds = new Set(Object.values(meta.equipped || {}).filter(Boolean));
  if (equippedIds.has(uid)) return { ok: false, reason: 'equipped' };
  const rDef = RARITIES[item.rarity] || RARITIES.common;
  const gold = rDef.salvageGold + (item.plus || 0) * 20;
  const shards = rDef.salvageShards + (item.plus || 0) * 2;
  meta.gear.splice(idx, 1);
  meta.gold = (meta.gold || 0) + gold;
  meta.shards = (meta.shards || 0) + shards;
  return { ok: true, gold, shards };
}

function salvageByRarity(meta, maxRarity = 'rare') {
  if (!meta || !Array.isArray(meta.gear)) return { count: 0, gold: 0, shards: 0 };
  const limit = (RARITIES[maxRarity] || RARITIES.rare).rank;
  const equippedIds = new Set(Object.values(meta.equipped || {}).filter(Boolean));
  let count = 0, gold = 0, shards = 0;
  for (let i = meta.gear.length - 1; i >= 0; i--) {
    const item = meta.gear[i];
    const rDef = RARITIES[item.rarity] || RARITIES.common;
    if (equippedIds.has(item.uid) || rDef.rank > limit) continue;
    const res = salvageGear(meta, item.uid);
    if (res.ok) { count++; gold += res.gold; shards += res.shards; }
  }
  return { count, gold, shards };
}

// Codex Entries & 14 Claimable Achievements
const MONSTER_CODEX = [
  { id: 'skeleton', name: '서리 해골 기사', boss: false, desc: '얼어붙은 성당의 병사. 무리를 지어 압박합니다.' },
  { id: 'bat', name: '어둠 박쥐', boss: false, desc: '빠른 속도로 몰려드는 야행성 괴수.' },
  { id: 'ghoul', name: '잿빛 구울', boss: false, desc: '굶주린 속도로 덤벼드는 돌격 망자.' },
  { id: 'acolyte', name: '화염 사제', boss: false, desc: '원거리에서 화염탄을 쏘는 이단 사제.' },
  { id: 'brute', name: '철갑 거수', boss: false, desc: '육중한 갑옷과 높은 체력을 지닌 정예 괴수.' },
  { id: 'guard', name: '봉인 수호병', boss: false, desc: '대성당의 봉인을 지키는 정예 근위대.' },
  { id: 'mage', name: '화염 대사제', boss: false, desc: '강력한 화염구를 영창하는 성당의 마법사.' },
  { id: 'boss', name: '★ 망령 군주', boss: true, desc: '스테이지 1 · 잿빛 대성당의 지배자. 멸망의 낙인과 회전 탄막을 구사합니다.' },
  { id: 'lich', name: '★ 서리 여제', boss: true, desc: '스테이지 2 · 빙결의 지하 납골당의 여제. 부채꼴 눈보라와 얼음 감옥으로 전장을 얼립니다.' },
  { id: 'overlord', name: '★ 심연의 대군주', boss: true, desc: '스테이지 3 · 심연의 용암 성소의 악마 군주. 유성우와 용암 분출로 모든 것을 태웁니다.' }
];

const ACHIEVEMENTS = [
  { id: 'first_blood', name: '첫 번째 수확', desc: '적 누적 10마리 처치', target: 10, val: m => m.totalKills || 0, gold: 80, shards: 2 },
  { id: 'slayer_100', name: '성당의 청소부', desc: '적 누적 100마리 처치', target: 100, val: m => m.totalKills || 0, gold: 160, shards: 4 },
  { id: 'slayer_500', name: '대성당의 사신', desc: '적 누적 500마리 처치', target: 500, val: m => m.totalKills || 0, gold: 400, shards: 10 },
  { id: 'first_evo', name: '서리의 진화', desc: '무기 진화 1회 달성', target: 1, val: m => m.evolutions || 0, gold: 200, shards: 4 },
  { id: 'evo_master', name: '만년빙의 대가', desc: '무기 진화 3회 달성', target: 3, val: m => m.evolutions || 0, gold: 350, shards: 8, legendary: true },
  { id: 'clear_abbey', name: '잿빛 대성당 정복', desc: '스테이지 1 보스 망령 군주 격파', target: 1, val: m => (m.codex?.stagesCleared || []).includes('abbey') ? 1 : 0, gold: 250, shards: 5 },
  { id: 'clear_crypt', name: '빙결 납골당 정복', desc: '스테이지 2 보스 서리 여제 격파', target: 1, val: m => (m.codex?.stagesCleared || []).includes('crypt') ? 1 : 0, gold: 380, shards: 8 },
  { id: 'clear_sanctum', name: '심연의 성소 정복', desc: '스테이지 3 보스 심연의 대군주 격파', target: 1, val: m => (m.codex?.stagesCleared || []).includes('sanctum') ? 1 : 0, gold: 600, shards: 15, legendary: true },
  { id: 'ult_unleashed', name: '궁극의 각성', desc: '궁극기(ULT) 1회 발동', target: 1, val: m => m.ultUses || 0, gold: 120, shards: 3 },
  { id: 'gear_collector', name: '전리품 수집가', desc: '장비 누적 5개 획득', target: 5, val: m => m.gearFound || 0, gold: 180, shards: 5 },
  { id: 'master_smith', name: '대장장이의 혼', desc: '장비 +3 이상 강화 달성', target: 3, val: m => m.maxGearPlus || 0, gold: 250, shards: 6 },
  { id: 'combo_50', name: '폭풍의 연격', desc: '최고 50 콤보 달성', target: 50, val: m => m.maxCombo || 0, gold: 200, shards: 5 },
  { id: 'survivor_5m', name: '칠흑의 생존자', desc: '서바이버즈 5분(300초) 이상 생존', target: 300, val: m => Math.floor(m.bestSurvival || 0), gold: 260, shards: 6 },
  { id: 'hidden_seeker', name: '숨겨진 진실', desc: '히든 캐릭터 1명 이상 해금', target: 1, val: m => (m.unlocked || []).filter(id => CLASSES[id]?.hidden).length, gold: 300, shards: 8, legendary: true }
];

function getAchievementsStatus(meta) {
  const claimedSet = new Set(meta?.achievements?.claimed || []);
  return ACHIEVEMENTS.map(a => {
    const progress = Math.min(a.target, Math.max(0, a.val(meta || {})));
    return {
      id: a.id, name: a.name, desc: a.desc, target: a.target, progress,
      done: progress >= a.target, claimed: claimedSet.has(a.id),
      gold: a.gold, shards: a.shards, legendary: Boolean(a.legendary)
    };
  });
}

function claimAchievement(meta, id) {
  const def = ACHIEVEMENTS.find(a => a.id === id);
  if (!def || !meta) return { ok: false, reason: 'unknown' };
  meta.achievements = meta.achievements || { claimed: [] };
  if (meta.achievements.claimed.includes(id)) return { ok: false, reason: 'claimed' };
  if (def.val(meta) < def.target) return { ok: false, reason: 'incomplete' };
  meta.achievements.claimed.push(id);
  meta.gold = (meta.gold || 0) + def.gold;
  meta.totalGoldEarned = (meta.totalGoldEarned || 0) + def.gold;
  meta.shards = (meta.shards || 0) + def.shards;
  let gear = null;
  if (def.legendary) {
    gear = generateGear({ rarity: 'legendary' });
    meta.gear = meta.gear || [];
    if (meta.gear.length < 60) meta.gear.push(gear);
    meta.gearFound = (meta.gearFound || 0) + 1;
  }
  return { ok: true, gold: def.gold, shards: def.shards, gear };
}

const POWERUPS = [
  { id: 'might', name: '서리의 힘', desc: '모든 공격 피해 +10%', max: 5, base: 80, step: 0.10, icon: '⚔' },
  { id: 'maxHp', name: '불굴의 심장', desc: '최대 체력 +30', max: 5, base: 70, step: 30, icon: '♥' },
  { id: 'armor', name: '빙철 갑옷', desc: '받는 피해 -4%', max: 5, base: 90, step: 0.04, icon: '🛡' },
  { id: 'speed', name: '신속의 발걸음', desc: '이동 속도 +6%', max: 5, base: 75, step: 0.06, icon: '💨' },
  { id: 'cooldown', name: '영창 가속', desc: '쿨타임 -5%', max: 5, base: 110, step: 0.05, icon: '⏳' },
  { id: 'magnet', name: '영혼 인력', desc: '경험치 흡수 범위 +20%', max: 5, base: 65, step: 0.20, icon: '🧲' },
  { id: 'growth', name: '고대의 지혜', desc: '경험치 획득 +10%', max: 5, base: 95, step: 0.10, icon: '✦' },
  { id: 'revive', name: '불사의 서약', desc: '런당 1회 부활 + 빙결 충격파', max: 1, base: 350, step: 1, icon: '✟' }
];

const WEAPONS = {
  lance: {
    id: 'lance', name: '얼음 창', max: 5, pair: 'tome', icon: 0, glyph: '❄', color: '#6ae6ff',
    desc: '가장 가까운 적에게 얼음 창을 자동 발사합니다.',
    lvDesc: [
      '가장 가까운 적에게 얼음 창을 발사합니다.',
      '피해량 +35%, 발사 속도 향상',
      '투사체 +1, 적 1체 관통',
      '피해량 +30%, 발사 속도 향상',
      '투사체 +1, 관통 +1, 피해량 +25%'
    ],
    evo: { id: 'eternal_lance', name: '만년빙의 창', desc: '초고속 관통 빙결 창을 쉴 새 없이 연사합니다.', glyph: '💠', color: '#b4f8ff' }
  },
  orbit: {
    id: 'orbit', name: '서리 궤도', max: 5, pair: 'hourglass', icon: 1, glyph: '◎', color: '#78d4ff',
    desc: '주변을 공전하는 얼음 결정으로 적을 밀쳐냅니다.',
    lvDesc: [
      '주변을 도는 얼음 결정 2개를 소환합니다.',
      '결정 +1, 공전 반경 증가',
      '회전 속도 +25%, 피해량 +30%',
      '결정 +1, 지속시간 증가',
      '결정 +1, 피해량 +35%'
    ],
    evo: { id: 'eternal_orbit', name: '영원의 서리고리', desc: '6개의 빛나는 서리 칼날이 영구히 고속 공전합니다.', glyph: '❂', color: '#aef4ff' }
  },
  aura: {
    id: 'aura', name: '한기의 장막', max: 5, pair: 'chalice', icon: 6, glyph: '◯', color: '#9bc4ff',
    desc: '근접한 적에게 지속 냉기 피해와 둔화·밀침을 줍니다.',
    lvDesc: [
      '주변 적에게 냉기 피해와 둔화를 주는 장막을 펼칩니다.',
      '장막 반경 +20%, 피해량 +35%',
      '타격 주기 단축, 밀침 강화',
      '장막 반경 +20%, 피해량 +35%',
      '강력한 냉기 파동과 큰 피해 증가'
    ],
    evo: { id: 'soul_eater', name: '영혼 포식자', desc: '적 처치 시 체력을 흡수하고 장막 위력이 영구 누적됩니다.', glyph: '🩸', color: '#ff7d9e' }
  },
  storm: {
    id: 'storm', name: '천둥 낙뢰', max: 5, pair: 'seal', icon: 7, glyph: '⚡', color: '#ffe378',
    desc: '무작위 적의 머리 위에 서리 낙뢰를 떨어뜨립니다.',
    lvDesc: [
      '무작위 적에게 광역 낙뢰 1발을 내리꽂습니다.',
      '낙뢰 +1, 폭발 반경 증가',
      '피해량 +35%, 쿨타임 감소',
      '낙뢰 +1, 폭발 반경 증가',
      '낙뢰 +2, 피해량 +30%'
    ],
    evo: { id: 'storm_judgment', name: '폭풍의 심판', desc: '이중 연쇄 낙뢰가 전장을 강타해 광역 충격파를 일으킵니다.', glyph: '⛈', color: '#fff0a0' }
  },
  glacier: {
    id: 'glacier', name: '빙하 장판', max: 5, pair: 'relic', icon: 2, glyph: '❖', color: '#5cc8ff',
    desc: '적 발밑에 냉기 지대를 생성해 지속 피해를 줍니다.',
    lvDesc: [
      '적 주변 바닥에 냉기 장판 1개를 생성합니다.',
      '장판 +1, 반경 +18%',
      '지속시간 증가, 피해량 +30%',
      '장판 +1, 반경 +18%',
      '장판 +1, 피해량 +35%, 둔화 강화'
    ],
    evo: { id: 'absolute_zero', name: '절대영도', desc: '플레이어를 따라 이동하며 확장되는 거대 빙결 지대를 형성합니다.', glyph: '🧊', color: '#8ef5ff' }
  },
  scythe: {
    id: 'scythe', name: '서리 대낫', max: 5, pair: 'clover', icon: 5, glyph: '☾', color: '#d8b4ff',
    desc: '적을 관통한 뒤 되돌아오는 회전 대낫을 던집니다.',
    lvDesc: [
      '가까운 적 방향으로 관통 부메랑 대낫을 투척합니다.',
      '피해량 +35%, 회전 반경 확대',
      '대낫 +1, 비행 속도 증가',
      '피해량 +35%, 쿨타임 감소',
      '대낫 +1, 강력한 치명타 배율'
    ],
    evo: { id: 'judgment_scythe', name: '심판의 대낫', desc: '거대한 치명타 회전낫이 무리를 가르고 되돌아옵니다.', glyph: '⚔', color: '#ffbe78' }
  }
};

const PASSIVES = {
  tome: { id: 'tome', name: '마력 서적', max: 5, pair: 'lance', glyph: '📖', color: '#78b8ff', desc: '모든 무기·스킬 쿨타임 -8% (레벨당)' },
  hourglass: { id: 'hourglass', name: '혹한의 모래시계', max: 5, pair: 'orbit', glyph: '⌛', color: '#9ee8ff', desc: '무기 지속시간 +15% (레벨당)' },
  chalice: { id: 'chalice', name: '붉은 성배', max: 5, pair: 'aura', glyph: '🍷', color: '#ff7088', desc: '초당 체력 재생 +1.6 (레벨당)' },
  seal: { id: 'seal', name: '복제의 인장', max: 3, pair: 'storm', glyph: '✦', color: '#ffe078', desc: '모든 무기 투사체/타격 수 +1 (레벨당)' },
  relic: { id: 'relic', name: '인력의 성유물', max: 5, pair: 'glacier', glyph: '◈', color: '#b490ff', desc: '경험치 흡수 범위 +30% (레벨당)' },
  clover: { id: 'clover', name: '행운의 성표', max: 5, pair: 'scythe', glyph: '🍀', color: '#86f2a6', desc: '치명타 +8% · 행운 +18% (레벨당)' }
};

const WEAPON_IDS = Object.keys(WEAPONS);
const PASSIVE_IDS = Object.keys(PASSIVES);

function powerupCost(id, rank) {
  const def = POWERUPS.find(p => p.id === id);
  if (!def) return Infinity;
  return Math.round(def.base * (1 + rank * 0.75));
}

function createMeta(saved) {
  const ranks = {};
  for (const def of POWERUPS) {
    const raw = saved && saved.ranks ? Number(saved.ranks[def.id]) : 0;
    ranks[def.id] = Number.isFinite(raw) ? Math.max(0, Math.min(def.max, Math.floor(raw))) : 0;
  }
  const unlockedSet = new Set(BASE_UNLOCKED);
  if (Array.isArray(saved?.unlocked)) {
    for (const id of saved.unlocked) if (CLASSES[id]) unlockedSet.add(id);
  }
  const sel = saved?.selectedClass && unlockedSet.has(saved.selectedClass) ? saved.selectedClass : 'frost';
  const rawGear = Array.isArray(saved?.gear) ? saved.gear.filter(x => x && x.uid && GEAR_SLOTS[x.slot] && RARITIES[x.rarity]).slice(0, 60) : [];
  const gearIds = new Set(rawGear.map(x => x.uid));
  const equipped = { weapon: null, armor: null, ring: null, relic: null };
  if (saved?.equipped) {
    for (const slot of GEAR_SLOT_IDS) {
      if (saved.equipped[slot] && gearIds.has(saved.equipped[slot])) equipped[slot] = saved.equipped[slot];
    }
  }
  const uniqArr = arr => Array.isArray(arr) ? Array.from(new Set(arr.filter(Boolean))) : [];
  return {
    gold: Math.max(0, Math.floor(Number(saved?.gold) || 0)),
    shards: Math.max(0, Math.floor(Number(saved?.shards) || 0)),
    totalGoldEarned: Math.max(0, Math.floor(Number(saved?.totalGoldEarned) || Number(saved?.gold) || 0)),
    ranks,
    unlocked: Array.from(unlockedSet),
    selectedClass: sel,
    selectedRealm: Object.hasOwn(REALMS,saved?.selectedRealm) ? saved.selectedRealm : 'abbey',
    autoAttack: Boolean(saved?.autoAttack),
    bgmVol: Number.isFinite(Number(saved?.bgmVol)) ? Math.max(0, Math.min(1, Number(saved.bgmVol))) : 0.45,
    sfxVol: Number.isFinite(Number(saved?.sfxVol)) ? Math.max(0, Math.min(1, Number(saved.sfxVol))) : 0.85,
    bestSurvival: Math.max(0, Number(saved?.bestSurvival) || 0),
    bestClassic: Math.max(0, Number(saved?.bestClassic) || 0),
    totalKills: Math.max(0, Math.floor(Number(saved?.totalKills) || 0)),
    bossKills: Math.max(0, Math.floor(Number(saved?.bossKills) || 0)),
    evolutions: Math.max(0, Math.floor(Number(saved?.evolutions) || 0)),
    runs: Math.max(0, Math.floor(Number(saved?.runs) || 0)),
    maxCombo: Math.max(0, Math.floor(Number(saved?.maxCombo) || 0)),
    ultUses: Math.max(0, Math.floor(Number(saved?.ultUses) || 0)),
    gearFound: Math.max(rawGear.length, Math.floor(Number(saved?.gearFound) || 0)),
    maxGearPlus: Math.max(0, Math.floor(Number(saved?.maxGearPlus) || 0)),
    gear: rawGear,
    equipped,
    codex: {
      monsters: uniqArr(saved?.codex?.monsters),
      bosses: uniqArr(saved?.codex?.bosses),
      weapons: uniqArr(saved?.codex?.weapons),
      evolutions: uniqArr(saved?.codex?.evolutions),
      stagesCleared: uniqArr(saved?.codex?.stagesCleared)
    },
    achievements: {
      claimed: uniqArr(saved?.achievements?.claimed)
    }
  };
}

function unlockClass(meta, id) {
  if (!CLASSES[id]) return false;
  if (!Array.isArray(meta.unlocked)) meta.unlocked = [...BASE_UNLOCKED];
  if (meta.unlocked.includes(id)) return false;
  meta.unlocked.push(id);
  return true;
}

function checkUnlocks(meta) {
  const newly = [];
  if ((meta.bossKills >= 1 || meta.totalKills >= 150) && unlockClass(meta, 'wraith')) newly.push('wraith');
  if ((meta.evolutions >= 1 || meta.totalGoldEarned >= 300) && unlockClass(meta, 'valkyrie')) newly.push('valkyrie');
  if ((((meta.codex?.stagesCleared || []).includes('sanctum')) || meta.totalKills >= 500) && unlockClass(meta, 'chrono')) newly.push('chrono');
  return newly;
}

function buyPowerup(meta, id) {
  const def = POWERUPS.find(p => p.id === id);
  if (!def) return { ok: false, reason: 'unknown' };
  const rank = meta.ranks[id] || 0;
  if (rank >= def.max) return { ok: false, reason: 'max' };
  const cost = powerupCost(id, rank);
  if (meta.gold < cost) return { ok: false, reason: 'gold', cost };
  meta.gold -= cost;
  meta.ranks[id] = rank + 1;
  return { ok: true, cost, rank: meta.ranks[id] };
}

function refundPowerups(meta) {
  let refunded = 0;
  for (const def of POWERUPS) {
    const rank = meta.ranks[def.id] || 0;
    for (let r = 0; r < rank; r++) refunded += powerupCost(def.id, r);
    meta.ranks[def.id] = 0;
  }
  meta.gold += refunded;
  return refunded;
}

function createGame(options = {}) {
  const mode = options && options.mode === 'survivors' ? 'survivors' : 'classic';
  const survivors = mode === 'survivors';
  const heroClass = (options && options.heroClass && CLASSES[options.heroClass]) ? options.heroClass : 'frost';
  const clsDef = CLASSES[heroClass];
  const realm = Object.hasOwn(REALMS,options?.realm) ? options.realm : 'abbey';
  const region = REALMS[realm];
  const mapSize = realm==='abbey' ? (options?.mapSize || (survivors?'grand':'classic')) : realm;
  const grand = mapSize !== 'classic';
  const meta = createMeta(options && options.meta);
  const iso = 0.74;
  const dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) / iso);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  let rngState = ((options && Number.isFinite(options.seed)) ? options.seed : ((Date.now() ^ 0x9e3779b9) >>> 0)) || 1337;
  function rand() {
    rngState = (Math.imul(1664525, rngState) + 1013904223) >>> 0;
    return rngState / 4294967296;
  }

  const boundary = (grand ? region.boundary : CLASSIC_BOUNDARY).map(([x,y])=>[x,y]);
  const walls = boundary.map(([x, y], i) => {
    const [endX, endY] = boundary[(i + 1) % boundary.length];
    const dx = endX - x, dy = (endY - y) / iso;
    return { x, y, dx, dy, length2: dx * dx + dy * dy };
  });

  function isInside(x, y) {
    for (let i = 0; i < boundary.length; i++) {
      const [ax, ay] = boundary[i], [bx, by] = boundary[(i + 1) % boundary.length];
      if ((bx - ax) * (y - ay) - (by - ay) * (x - ax) < -1e-6) return false;
    }
    return true;
  }

  const rks = meta.ranks;
  const gearBonus = getGearBonuses(meta);
  const hasGear = Object.values(gearBonus).some(v => v > 0);
  const isClassicDefaultFrost = !survivors && heroClass === 'frost' && !hasGear;
  const isBoss = e => Boolean(e && (e.type === 'boss' || e.type === 'lich' || e.type === 'overlord'));
  const baseMaxHp = (isClassicDefaultFrost ? 260 : clsDef.hp + (survivors ? rks.maxHp * 30 : 0)) + gearBonus.maxHp;
  const p = {
    x: 1050, y: 700, dx: Math.sin(.56), dy: Math.cos(.56) * iso, moving: false, cast: 0, dash: 0, inv: 0, hit: 0,
    vx: 0, vy: 0, stride: 0,
    heroClass,
    hp: baseMaxHp, maxHp: baseMaxHp, mp: 120, maxMp: 120, potions: 3, level: 1, xp: 0, nextXp: 5,
    ult: 0, ultMax: 100, rewindHealCd: 0,
    cd: [0, 0, 0, 0, 0],
    baseCd: isClassicDefaultFrost ? [0.32, 4.8, 5.8, 1.85, 3] : clsDef.baseCd.slice(),
    cost: survivors ? [0, 0, 0, 0, 0] : [0, 30, 42, 0, 0],
    range: clsDef.shot?.range ?? (heroClass === 'paladin' ? 370 : 540),
    novaRadius: clsDef.pulse?.r ?? (heroClass === 'pyro' ? 245 : heroClass === 'valkyrie' ? 255 : 200),
    spikeRadius: clsDef.radius ?? (heroClass === 'pyro' ? 185 : heroClass === 'wraith' ? 140 : 145),
    power: (isClassicDefaultFrost ? 1 : clsDef.power * (survivors ? (1 + rks.might * 0.10) : 1)) * (1 + gearBonus.powerPct / 100),
    armor: isClassicDefaultFrost ? 0 : Math.min(0.65, clsDef.armor + (survivors ? rks.armor * 0.04 : 0)),
    moveSpeed: (isClassicDefaultFrost ? 270 : clsDef.speed * (survivors ? (1 + rks.speed * 0.06) : 1)) * (1 + gearBonus.speedPct / 100),
    metaCdMult: isClassicDefaultFrost ? 1 : Math.max(0.28, clsDef.cdMult * (survivors ? (1 - rks.cooldown * 0.05) : 1) * (1 - gearBonus.cdPct / 100)),
    magnetBase: survivors ? 125 * (1 + rks.magnet * 0.20) : 72,
    xpMult: survivors ? 1 + rks.growth * 0.10 : 1,
    baseCrit: (isClassicDefaultFrost ? 0 : clsDef.crit) + gearBonus.critPct / 100,
    critDmgBonus: gearBonus.critDmgPct / 100,
    bossDmgMult: 1 + gearBonus.bossDmgPct / 100,
    lifesteal: gearBonus.lifesteal,
    gearProjBonus: gearBonus.projBonus,
    baseRegen: isClassicDefaultFrost ? 0 : clsDef.regen,
    revives: survivors ? (rks.revive + clsDef.revives) : clsDef.revives,
    revivedCount: 0,
    hasteBuff: 0,
    ambushBuff: 0,
    lance: 26, freeze: 2, frozenBonus: 1.45, pierce: 0, drain: 0
  };

  let windup = null;
  let punches = 0;
  let nextEnemyId = 1;
  let nextEntityId = 1;
  let pendingLevelUps = 0;
  let necroSummonCd = 1.2;

  const sealCoords = region.seals || (grand
    ? [[180, 360], [1860, 220], [1760, 1220]]
    : [[530, 530], [1500, 400], [1460, 970]]);
  const sites=(region.sites||[]).map(([x,y],i)=>({
    x,y,
    r:realm==='grove'?82:realm==='crypt'?96:realm==='sanctum'?105:103,
    t:realm==='grove'?0:3+i*.73,
    kind:realm==='grove'?'spring':realm==='crypt'?'geyser':realm==='sanctum'?'lavaring':'vent'
  }));
  const seals = survivors ? [] : sealCoords.map(([x, y]) => ({ x, y, done: false, left: 5, total: 5 }));

  const weapons = survivors
    ? clsDef.startWeapons.map(id => ({ id, lv: 1, evolved: false, cd: 0.15, active: 0, phase: 0, soulBonus: 0 }))
    : [];
  const passives = [];

  const g = {
    mode, mapSize, heroClass, p, realm, sites, mapScale:grand?region.scale:1,
    bossType: region.bossType || 'boss', bossName: region.bossName || '망령 군주',
    enemies: [], minions: [], shots: [], zones: [], drops: [], seals, boundary, events: [],
    gems: [], pools: [], orbitals: [], pendingBolts: [],
    aura: { active: false, r: 0, evolved: false, pulse: 0 },
    weapons, passives, rerolls: 2,
    goldEarned: 0, wave: 1, endless: false, bossSpawned: false, bossDefeated: false, evolutionsCount: 0,
    timeStop: 0, combo: 0, comboTimer: 0, maxCombo: 0, ultUses: 0,
    damageLog: {}, lootedGear: [], encountered: new Set(),
    chest: null,
    phase: 'play', choices: [], kills: 0, time: 0,
    step, upgrade, spikeCenter,
    reroll, skipUpgrade, claimChest, continueEndless,
    getStats, spawnWaveNow: null, spawnBossNow: null, castUltimate: null
  };

  /** @type {Array<Array<[string,string,string,number,()=>void]>>} */
  const levels = [
    [
      ['lance', '관통하는 서리', '기본 공격이 적을 추가 관통하고 피해가 30% 증가합니다.', 0,
        () => { p.pierce += 1; p.lance *= 1.3; }],
      ['nova', '한겨울의 심장', 'Q 기술 반경이 35% 넓어지고 빙결이 1초 늘어납니다.', 1,
        () => { p.novaRadius *= 1.35; p.freeze += 1; }],
      ['guard', '수호자의 맹세', '최대 체력이 80 늘고 체력을 모두 회복합니다.', 6,
        () => { p.maxHp += 80; p.hp = p.maxHp; }]
    ],
    [
      ['spikes', '빙하의 파열', 'E 기술 반경이 30% 넓어지고 재사용 시간이 2초 줄어듭니다.', 2,
        () => { p.spikeRadius *= 1.3; p.baseCd[2] = Math.max(1.5, p.baseCd[2] - 2); }],
      ['dash', '유령 걸음', '회피 재사용 시간이 절반으로 줄고 무적이 0.2초 늘어납니다.', 3,
        () => { p.baseCd[3] *= 0.5; p.longDash = true; }],
      ['shatter', '결정 파쇄', '빙결된 적에게 주는 피해가 기본 피해의 230%로 증가합니다.', 7,
        () => { p.frozenBonus = 2.3; }]
    ],
    [
      ['power', '파멸의 각인', '모든 공격의 피해가 35% 증가합니다.', 5,
        () => { p.power *= 1.35; }],
      ['drain', '붉은 계약', '기본 공격이 적중할 때마다 체력을 4 회복합니다.', 4,
        () => { p.drain = 4; }],
      ['haste', '끝없는 겨울', '모든 기술의 재사용 시간이 30% 줄고 마나 소모가 절반이 됩니다.', 7,
        () => { p.baseCd = p.baseCd.map(v => v * 0.7); p.cost = p.cost.map(v => v / 2); }]
    ]
  ];

  function emit(type, at, data) {
    g.events.push({ type, x: at.x, y: at.y, ...data });
  }
  const toast = text => emit('toast', p, { text });

  function move(a, dx, dy, amount) {
    const length = Math.hypot(dx, dy / iso) || 1;
    const x = a.x + dx * amount / length, y = a.y + dy * amount / length;
    a.x = x;
    a.y = y;
    let nearest = Infinity;
    for (const w of walls) {
      const u = x - w.x, v = (y - w.y) / iso;
      if (w.dx * v >= w.dy * u) continue;
      const t = clamp((u * w.dx + v * w.dy) / w.length2, 0, 1);
      const d2 = (u - t * w.dx) ** 2 + (v - t * w.dy) ** 2;
      if (d2 < nearest) {
        a.x = w.x + t * w.dx;
        a.y = w.y + t * w.dy * iso;
        nearest = d2;
      }
    }
  }

  function spikeCenter(target) {
    const center = { x: p.x, y: p.y };
    move(center, target.x - p.x, target.y - p.y, Math.min(490, dist(p, target)));
    return center;
  }

  function face(a, dx, dy) {
    const length = Math.hypot(dx, dy);
    if (length > 0) { a.dx = dx / length; a.dy = dy / length; }
  }

  function passiveLv(id) {
    const found = passives.find(x => x.id === id);
    return found ? found.lv : 0;
  }

  function getStats() {
    const tome = passiveLv('tome');
    const hourglass = passiveLv('hourglass');
    const chalice = passiveLv('chalice');
    const seal = passiveLv('seal');
    const relic = passiveLv('relic');
    const clover = passiveLv('clover');
    return {
      power: p.power * (p.ambushBuff > 0 ? 1.35 : 1) *
        (heroClass === 'berserker' ? 1 + .6 * (1 - p.hp / p.maxHp) : 1),
      cdMult: Math.max(0.28, p.metaCdMult * (1 - tome * 0.08)),
      durMult: 1 + hourglass * 0.15,
      regen: p.baseRegen + chalice * 1.6,
      bonusAmount: seal + (p.gearProjBonus || 0),
      magnetRadius: p.magnetBase * (1 + relic * 0.30),
      critChance: Math.min(0.85, p.baseCrit + clover * 0.08),
      luck: 1 + clover * 0.18
    };
  }

  function spawn(type, x, y, seal, extra = null) {
    const boss = type === 'boss' || type === 'lich' || type === 'overlord';
    const elite = !!(extra && extra.elite);
    let hp;
    if (survivors) {
      const m = g.time / 60;
      const scale = 1 + m * 0.25 + (m > 10 ? (m - 10) * 0.35 : 0);
      const baseTable = {
        skeleton: 52, bat: 34, ghoul: 75, acolyte: 92, brute: 225, guard: 185, mage: 155,
        boss: 8200, lich: 9400, overlord: 11200
      };
      hp = Math.round((baseTable[type] || 60) * scale * (elite ? 5.0 : 1));
    } else {
      hp = boss ? (type === 'overlord' ? 9600 : type === 'lich' ? 8600 : 7850) : (type === 'guard' ? 480 : 360) + seal * 70;
    }
    const id = survivors ? nextEnemyId++ : (g.kills + g.enemies.length + 1);
    const e = {
      id, type, x, y, homeX: x, homeY: y, seal, hp, maxHp: hp, dx: -1, dy: 0,
      moving: false, cast: 0, castDuration: 0, hit: 0, frozen: 0, active: boss || survivors, enraged: false,
      pushX: 0, pushY: 0, elite, timeEchoDmg: 0,
      cd: boss ? 1.25 : 0.3 + (id % 5) * 0.19, attack: 0,
      orbitCd: 0, touchCd: 0, xpValue: extra?.xp || (boss ? 100 : elite ? 28 : type === 'brute' ? 8 : type === 'acolyte' ? 4 : type === 'ghoul' ? 3 : 2)
    };
    if (extra && extra.hp) { e.hp = e.maxHp = extra.hp; }
    if (extra && extra.name) e.name = extra.name;
    else if (type === 'lich') e.name = '서리 여제';
    else if (type === 'overlord') e.name = '심연의 대군주';
    else if (type === 'boss') e.name = '망령 군주';
    g.encountered.add(type);
    face(e, p.x - x, p.y - y);
    g.enemies.push(e);
    return e;
  }

  /** @param {{x: number, y: number}} [at] */
  function summonMinion(at = p, empowered = false) {
    if (g.minions.length >= 4) return null;
    const ang = rand() * Math.PI * 2;
    const m = {
      id: 900000 + (nextEntityId++),
      type: 'minion',
      x: at.x + Math.cos(ang) * 44,
      y: at.y + Math.sin(ang) * 44 * iso,
      dx: p.dx, dy: p.dy,
      moving: false, hit: 0, frozen: 0,
      attackCd: 0.25, swing: 0, life: empowered ? 36 : 26,
      damage: empowered ? 46 : 28
    };
    move(m, 0, 0, 0);
    g.minions.push(m);
    emit('nova', m, { r: 48, style: 'necro' });
    return m;
  }
  if (heroClass === 'necro') {
    summonMinion(p, false);
    summonMinion(p, false);
  }

  if (!survivors) {
    const packs = grand
      ? [
          [[390, 450], [210, 520], [110, 290], [320, 240], [50, 420]],
          [[1660, 320], [1890, 430], [2020, 210], [1740, 120], [2120, 450]],
          [[1580, 1080], [1820, 990], [1940, 1140], [2040, 960], [1820, 1340]]
        ]
      : [
          [[747, 625], [550, 698], [458, 446], [655, 410], [382, 587]],
          [[1332, 479], [1540, 597], [1625, 399], [1382, 343], [1725, 612]],
          [[1342, 877], [1520, 805], [1618, 904], [1690, 782], [1510, 1088]]
        ];
    packs.forEach((pack, i) => pack.forEach(([x, y], j) => {
      if(region.seals){
        const a=2*Math.PI*j/pack.length+i*1.2;
        x=seals[i].x+Math.cos(a)*(j<3?158:233);
        y=seals[i].y+Math.sin(a)*(j<3?158:233)*iso;
      }
      spawn(j > 2 ? 'mage' : 'guard', x, y, i);
    }));
  }

  function heal(value, show = true) {
    const gain = Math.min(p.maxHp - p.hp, Math.round(value));
    p.hp += gain;
    if (show && gain > 0) emit('heal', p, { text: '+' + gain, color: '#96efb6' });
  }

  function triggerRevive() {
    p.revives--;
    p.revivedCount++;
    p.hp = Math.max(1, Math.round(p.maxHp * 0.6));
    p.inv = 2.5;
    p.hit = 0;
    emit('nova', p, { r: 290, revive: true });
    toast('불사의 서약 발동! 체력 회복 및 서리 충격파');
    for (const e of g.enemies) {
      if (e.hp <= 0) continue;
      const d = dist(e, p);
      if (d < 340) {
        const dx = (e.x - p.x) || 1, dy = (e.y - p.y) / iso;
        const len = Math.hypot(dx, dy) || 1;
        e.pushX = (dx / len) * 46;
        e.pushY = (dy / len) * 46;
        if (e.type !== 'boss') e.frozen = Math.max(e.frozen, 2.2);
      }
    }
    g.shots = g.shots.filter(s => s.type !== 'fire');
  }

  function hurt(value) {
    if (p.inv > 0 || p.hp <= 0) return;
    const amount = Math.max(1, Math.round(value * (1 - p.armor)));
    p.hp = Math.max(0, p.hp - amount);
    p.hit = 0.18;
    p.inv = survivors ? 0.42 : 0.46;
    emit('damage', p, { text: '−' + amount, color: '#ff806c', target: 'player', id: 0, damage: amount });
    if (!p.hp) {
      if (p.revives > 0) triggerRevive();
      else g.phase = 'dead';
    }
  }

  const MAX_GEMS = 60;
  function mergeGems() {
    if (g.gems.length <= MAX_GEMS) return;
    const candidates = g.gems.filter(gm => !gm.pull).sort((a, b) => dist(b, p) - dist(a, p));
    const take = Math.min(20, candidates.length - 4);
    if (take < 4) return;
    const removed = new Set(candidates.slice(0, take));
    let xp1 = 0, x1 = 0, y1 = 0, c1 = 0;
    let xp2 = 0, x2 = 0, y2 = 0, c2 = 0;
    const half = Math.floor(take / 2);
    for (let i = 0; i < take; i++) {
      const gm = candidates[i];
      if (i < half) { xp1 += gm.xp; x1 += gm.x; y1 += gm.y; c1++; }
      else { xp2 += gm.xp; x2 += gm.x; y2 += gm.y; c2++; }
    }
    g.gems = g.gems.filter(gm => !removed.has(gm));
    if (c1 > 0) g.gems.push({ id: nextEntityId++, x: x1 / c1, y: y1 / c1, xp: xp1, tier: 2, pull: false });
    if (c2 > 0) g.gems.push({ id: nextEntityId++, x: x2 / c2, y: y2 / c2, xp: xp2, tier: 2, pull: false });
  }

  function addGem(x, y, xp) {
    const tier = xp >= 18 ? 2 : xp >= 5 ? 1 : 0;
    g.gems.push({ id: nextEntityId++, x, y, xp, tier, pull: false });
    if (g.gems.length > MAX_GEMS) mergeGems();
  }

  function dropEquipment(at, opts = {}) {
    const item = generateGear({ rng: rand, ...opts });
    g.lootedGear.push(item);
    const rDef = RARITIES[item.rarity] || RARITIES.common;
    emit('loot', at, { item, rarity: item.rarity, color: rDef.color });
    toast(`장비 획득! [${rDef.name}] ${item.name}`);
    return item;
  }

  function kill(e, impact) {
    g.kills++;
    const boss = isBoss(e);
    p.ult = Math.min(p.ultMax, p.ult + (boss ? 35 : e.elite ? 18 : 4.5));
    emit('death', e, impact);
    if (heroClass === 'paladin') heal(3, false);
    if (heroClass === 'necro' && g.minions.length < 4 && rand() < 0.25) summonMinion(e, false);
    if (!survivors) {
      if (boss) {
        g.bossDefeated = true;
        dropEquipment(e, { boss: true, rarity: realm === 'sanctum' ? 'legendary' : undefined });
        p.xp = 1;
        g.phase = 'won';
        g.shots.length = g.zones.length = 0;
        return;
      }
      const seal = seals[e.seal];
      seal.left--;
      if (seal.left === 0) {
        seal.done = true;
        emit('seal', seal, { r: 160 });
      }
      const drop = (type, name) => g.drops.push({ type, name, x: e.x, y: e.y, seal: e.seal });
      if (seal.left === 2) drop('gear', ['빙정 반지', '기사의 인장', '심연의 목걸이'][e.seal]);
      if (seal.left === 1) drop('potion', '체력 물약');
      if (seal.left === 0 || seal.left === 4) drop('heal', '생명의 불씨');
      p.xp = Math.max(0, ...seals.filter(s => !s.done).map(s => s.total - s.left));
      return;
    }

    if (impact && impact.weapon === 'soul_eater') {
      const aw = weapons.find(w => w.id === 'aura' && w.evolved);
      if (aw) {
        aw.soulBonus = Math.min(1.0, (aw.soulBonus || 0) + 0.01);
        heal(3, false);
      }
    }
    if (boss) {
      g.bossDefeated = true;
      g.goldEarned += realm === 'sanctum' ? 400 : realm === 'crypt' ? 320 : 250;
      dropEquipment(e, { boss: true, rarity: realm === 'sanctum' ? 'legendary' : realm === 'crypt' ? 'epic' : undefined });
      if (!g.endless) {
        g.phase = 'won';
        g.shots = g.shots.filter(s => s.type !== 'fire');
        g.zones = g.zones.filter(z => z.type !== 'enemy');
        toast((e.name || g.bossName) + '을(를) 격파했습니다!');
      } else {
        g.drops.push({ id: nextEntityId++, type: 'chest', name: '보물상자', x: e.x, y: e.y });
        toast('보스 격파! 보물상자와 전설 전리품 획득');
      }
      return;
    }
    if (e.elite) {
      g.goldEarned += 35;
      if (p.potions < 5) p.potions++;
      g.drops.push({ id: nextEntityId++, type: 'chest', name: '보물상자', x: e.x, y: e.y });
      addGem(e.x + 18, e.y, e.xpValue);
      if (g.lootedGear.length === 0 || rand() < 0.72) dropEquipment(e, { elite: true });
      toast('엘리트 처치! 보물상자 드랍 · 물약 +1');
      return;
    }
    addGem(e.x, e.y, e.xpValue);
    const st = getStats();
    const r = rand();
    if (r < 0.08 * st.luck) {
      g.drops.push({ id: nextEntityId++, type: 'gold', name: '금화', x: e.x + (rand() - 0.5) * 18, y: e.y, value: 6 + Math.floor(rand() * 8) });
    } else if (r < 0.08 + 0.008 * st.luck) {
      g.drops.push({ id: nextEntityId++, type: 'magnet', name: '영혼 자석', x: e.x, y: e.y });
    } else if (r < 0.08 + 0.018 * st.luck) {
      g.drops.push({ id: nextEntityId++, type: 'heal', name: '생명의 불씨', x: e.x, y: e.y });
    } else if (r < 0.08 + 0.023 * st.luck) {
      g.drops.push({ id: nextEntityId++, type: 'bomb', name: '빙결 성유물', x: e.x, y: e.y });
    } else if (r < 0.08 + 0.027 * st.luck) {
      g.drops.push({ id: nextEntityId++, type: 'potion', name: '체력 물약', x: e.x, y: e.y });
    }
  }

  function damageSourceName(weaponKey) {
    if (!weaponKey) return clsDef.skills[0][0] || '기본 공격';
    if (WEAPONS[weaponKey]) return WEAPONS[weaponKey].name;
    for (const def of Object.values(WEAPONS)) if (def.evo.id === weaponKey) return def.evo.name;
    const map = {
      ult: ULTIMATES[heroClass]?.name || '궁극기',
      minion: '해골 망령 소환수',
      q: clsDef.skills[1][0],
      e: clsDef.skills[2][0],
      dash: clsDef.skills[3][0],
      time_echo: '시간 메아리 폭발',
      ice: clsDef.skills[0][0],
      holy: clsDef.skills[0][0],
      dagger: clsDef.skills[0][0],
      pyro: clsDef.skills[0][0],
      abyss: clsDef.skills[0][0],
      light: clsDef.skills[0][0]
    };
    return map[weaponKey] || weaponKey;
  }

  function hit(e, value, source, freeze = 0, extra = null) {
    if (e.hp <= 0) return;
    const boss = isBoss(e);
    const boosted = e.frozen > 0;
    const st = getStats();
    const allowCrit = survivors || heroClass !== 'frost' || hasGear;
    const critRoll = allowCrit ? (extra?.critBoost || 0) + st.critChance : 0;
    const crit = allowCrit && rand() < critRoll;
    const baseCritMult = (extra?.critMult || (heroClass === 'assassin' ? 2.1 : 1.75)) + (p.critDmgBonus || 0);
    const critMult = crit ? baseCritMult : 1;
    const effPower = isClassicDefaultFrost ? p.power : st.power;
    const bossBonus = (boss || e.elite) ? (p.bossDmgMult || 1) : 1;
    const damage = Math.max(1, Math.round(value * effPower * bossBonus * (boosted ? p.frozenBonus : 1) * critMult));
    const heavy = freeze > 0 || !!(extra && extra.heavy) || crit;
    let x = (heavy && !source.vx) ? e.x - source.x : (source.vx || (e.x - source.x));
    let y = ((heavy && !source.vy) ? e.y - source.y : (source.vy || (e.y - source.y))) / iso;
    if (Math.hypot(x, y) < 1) { x = e.x - p.x; y = (e.y - p.y) / iso; }
    if (!x && !y) { x = p.dx; y = p.dy / iso; }
    const length = Math.hypot(x, y);
    const dirX = x / length, dirY = y / length;
    const impact = { id: e.id, target: e.type, damage, heavy, boosted, crit, weapon: extra?.weapon || '', dirX, dirY };
    const kbScale = extra?.kb != null ? extra.kb : (heavy ? 30 : 5);
    const bossScale = boss ? 0.16 : e.elite ? 0.35 : 1;
    const strength = kbScale * bossScale;
    const impulse = survivors ? strength : strength * clamp((p.range - dist(e, p)) / 95, 0, 1);
    e.pushX = dirX * impulse;
    e.pushY = dirY * impulse;
    e.hp = Math.max(0, e.hp - damage);
    e.active = true;
    e.hit = 0.14;
    if (g.timeStop > 0 && extra?.weapon !== 'time_echo') {
      e.timeEchoDmg = (e.timeEchoDmg || 0) + Math.round(damage * 0.25);
    }
    if (p.lifesteal > 0 && !extra?.noLeech) heal(p.lifesteal, false);
    // Track DPS log, combo & Ultimate charge
    const srcName = damageSourceName(extra?.weapon);
    const entry = g.damageLog[srcName] || (g.damageLog[srcName] = { dmg: 0, hits: 0, crits: 0 });
    entry.dmg += damage;
    entry.hits++;
    if (crit) entry.crits++;
    g.combo++;
    g.comboTimer = 3.2;
    if (g.combo > g.maxCombo) g.maxCombo = g.combo;
    if (extra?.weapon !== 'ult') {
      p.ult = Math.min(p.ultMax, p.ult + (boss ? 2.4 : 1.4));
    }
    if (freeze > 0) {
      e.frozen = Math.max(e.frozen, freeze);
      if (!boss) {
        e.cast = 0;
        e.cd = Math.max(e.cd, 0.4);
        g.zones = g.zones.filter(z => z.owner !== e);
      }
    }
    emit('damage', e, { ...impact, text: crit ? damage + '!' : String(damage), color: crit ? '#ffe066' : boosted ? '#86e5ff' : '#fff2ca' });
    emit('hit', e, impact);
    if (!e.hp) kill(e, impact);
  }

  function nextXpFor(level) {
    return 5 + (level - 1) * 7 + (level > 10 ? (level - 10) * 6 : 0);
  }

  function buildChoices() {
    const pool = [];
    const ownedW = new Map(weapons.map(w => [w.id, w]));
    const ownedP = new Map(passives.map(x => [x.id, x]));
    const canNewWeapon = weapons.length < 6;
    const canNewPassive = passives.length < 6;

    for (const id of WEAPON_IDS) {
      const def = WEAPONS[id];
      const cur = ownedW.get(id);
      if (cur && (cur.lv >= def.max || cur.evolved)) continue;
      if (!cur && !canNewWeapon) continue;
      const nextLv = cur ? cur.lv + 1 : 1;
      const pairDef = PASSIVES[def.pair];
      pool.push({
        id: 'w:' + id, kind: 'weapon', itemId: id,
        title: def.name,
        badge: cur ? `Lv.${cur.lv} → ${nextLv}` : 'NEW 무기',
        desc: def.lvDesc[nextLv - 1] || def.desc,
        glyph: def.glyph, color: def.color, icon: def.icon,
        synergy: { withName: pairDef.name, evolvesTo: def.evo.name, ownedPair: ownedP.has(def.pair) },
        weight: cur ? 1.5 : 1.0
      });
    }
    for (const id of PASSIVE_IDS) {
      const def = PASSIVES[id];
      const cur = ownedP.get(id);
      if (cur && cur.lv >= def.max) continue;
      if (!cur && !canNewPassive) continue;
      const nextLv = cur ? cur.lv + 1 : 1;
      const pairDef = WEAPONS[def.pair];
      pool.push({
        id: 'p:' + id, kind: 'passive', itemId: id,
        title: def.name,
        badge: cur ? `Lv.${cur.lv} → ${nextLv}` : 'NEW 패시브',
        desc: def.desc,
        glyph: def.glyph, color: def.color, icon: 7,
        synergy: { withName: pairDef.name, evolvesTo: pairDef.evo.name, ownedPair: ownedW.has(def.pair) },
        weight: ownedW.has(def.pair) ? 1.7 : (cur ? 1.25 : 0.9)
      });
    }

    const st = getStats();
    const count = st.luck >= 1.35 ? 4 : 3;
    const picks = [];
    const available = pool.slice();
    while (picks.length < count && available.length > 0) {
      let total = 0;
      for (const item of available) total += item.weight;
      let r = rand() * total, idx = 0;
      for (let i = 0; i < available.length; i++) {
        r -= available[i].weight;
        if (r <= 0) { idx = i; break; }
      }
      picks.push(available.splice(idx, 1)[0]);
    }
    if (picks.length === 0) {
      picks.push(
        { id: 'bonus:heal', kind: 'bonus', title: '성당의 불씨', badge: '회복', desc: '최대 체력의 35%를 즉시 회복합니다.', glyph: '♥', color: '#86efb2', icon: 6 },
        { id: 'bonus:gold', kind: 'bonus', title: '성당의 금화 주머니', badge: '+45G', desc: '영구 강화에 쓸 금화 45개를 획득합니다.', glyph: '🪙', color: '#ffd966', icon: 5 }
      );
    }
    return picks;
  }

  function openUpgradeModal() {
    g.phase = 'upgrade';
    g.choices = buildChoices();
    emit('levelup', p, { level: p.level });
  }

  function gainXp(amount) {
    p.xp += amount * p.xpMult;
    while (p.xp >= p.nextXp) {
      p.xp -= p.nextXp;
      p.level++;
      p.nextXp = nextXpFor(p.level);
      pendingLevelUps++;
    }
    if (pendingLevelUps > 0 && g.phase === 'play') {
      pendingLevelUps--;
      openUpgradeModal();
    }
  }

  function openChest() {
    const st = getStats();
    const roll = rand() * st.luck;
    const tier = roll > 1.05 ? 5 : roll > 0.62 ? 3 : 1;
    const items = [];
    const ownedP = new Set(passives.map(x => x.id));

    const evoCandidates = weapons.filter(w => !w.evolved && w.lv >= WEAPONS[w.id].max && ownedP.has(WEAPONS[w.id].pair));
    for (const w of evoCandidates) {
      if (items.length >= tier) break;
      const def = WEAPONS[w.id];
      items.push({
        kind: 'evolve', weaponId: w.id, title: def.evo.name,
        fromName: def.name, pairName: PASSIVES[def.pair].name,
        desc: def.evo.desc, glyph: def.evo.glyph, color: def.evo.color
      });
    }

    const upgradeable = [
      ...weapons.filter(w => !w.evolved && w.lv < WEAPONS[w.id].max).map(w => ({ kind: 'weapon', ref: w, def: WEAPONS[w.id] })),
      ...passives.filter(x => x.lv < PASSIVES[x.id].max).map(x => ({ kind: 'passive', ref: x, def: PASSIVES[x.id] }))
    ];
    const simulatedLv = new Map();
    for (const u of upgradeable) simulatedLv.set(u.kind + ':' + u.ref.id, u.ref.lv);

    while (items.length < tier) {
      const valid = upgradeable.filter(u => simulatedLv.get(u.kind + ':' + u.ref.id) < u.def.max);
      if (valid.length > 0) {
        const pick = valid[Math.floor(rand() * valid.length)];
        const key = pick.kind + ':' + pick.ref.id;
        const nextLv = simulatedLv.get(key) + 1;
        simulatedLv.set(key, nextLv);
        items.push({
          kind: pick.kind, itemId: pick.ref.id, title: pick.def.name,
          badge: `Lv.${nextLv}`, desc: pick.kind === 'weapon' ? (pick.def.lvDesc[nextLv - 1] || pick.def.desc) : pick.def.desc,
          glyph: pick.def.glyph, color: pick.def.color
        });
      } else {
        items.push({
          kind: 'gold', title: '고대 금화 다발', badge: '+30G',
          desc: '영구 강화용 금화 30개를 획득합니다.', glyph: '🪙', color: '#ffd966', value: 30
        });
      }
    }

    const bonusGold = tier * 20 + Math.floor(rand() * 15);
    g.chest = { tier, items, bonusGold, applied: false };
    g.phase = 'chest';
    emit('chest', p, { tier });
  }

  function claimChest() {
    if (g.phase !== 'chest' || !g.chest) return false;
    if (!g.chest.applied) {
      g.chest.applied = true;
      g.goldEarned += g.chest.bonusGold;
      for (const item of g.chest.items) {
        if (item.kind === 'evolve') {
          const w = weapons.find(x => x.id === item.weaponId);
          if (w) { w.evolved = true; w.lv = WEAPONS[w.id].max + 1; w.cd = 0; g.evolutionsCount++; }
        } else if (item.kind === 'weapon') {
          const w = weapons.find(x => x.id === item.itemId);
          if (w && w.lv < WEAPONS[w.id].max) w.lv++;
        } else if (item.kind === 'passive') {
          const x = passives.find(o => o.id === item.itemId);
          if (x && x.lv < PASSIVES[x.id].max) x.lv++;
        } else if (item.kind === 'gold') {
          g.goldEarned += item.value || 30;
        }
      }
      heal(p.maxHp * 0.2, false);
    }
    g.chest = null;
    g.phase = 'play';
    p.inv = Math.max(p.inv, 1.2);
    if (pendingLevelUps > 0) {
      pendingLevelUps--;
      openUpgradeModal();
    }
    return true;
  }

  function reroll() {
    if (!survivors || g.phase !== 'upgrade' || g.rerolls <= 0) return false;
    g.rerolls--;
    g.choices = buildChoices();
    return true;
  }

  function skipUpgrade() {
    if (!survivors || g.phase !== 'upgrade') return false;
    g.choices = [];
    g.phase = 'play';
    p.inv = Math.max(p.inv, 0.7);
    if (pendingLevelUps > 0) {
      pendingLevelUps--;
      openUpgradeModal();
    }
    return true;
  }

  function continueEndless() {
    if (!survivors || g.phase !== 'won') return false;
    g.endless = true;
    g.phase = 'play';
    p.inv = 2.0;
    heal(p.maxHp * 0.45);
    toast('무한 생존 모드 시작! 더욱 거센 호드가 몰려옵니다');
    return true;
  }

  function collect(dt) {
    if (!survivors) {
      g.drops = g.drops.filter(item => {
        if (dist(item, p) > 72) return true;
        if (item.type === 'potion') {
          if (p.potions >= 5) return true;
          p.potions++;
          toast('체력 물약 +1');
        } else if (item.type === 'heal') {
          if (p.hp === p.maxHp) return true;
          heal(p.maxHp * 0.2);
        } else if (item.seal === 0) {
          p.power *= 1.12;
          toast(item.name + ' 획득 · 공격력 +12%');
        } else if (item.seal === 1) {
          p.armor += 0.12;
          toast(item.name + ' 획득 · 받는 피해 −12%');
        } else {
          p.maxHp += 50;
          heal(50);
          toast(item.name + ' 획득 · 최대 체력 +50');
        }
        return false;
      });
      return;
    }

    const st = getStats();
    const magR = st.magnetRadius;
    for (let i = g.gems.length - 1; i >= 0; i--) {
      const gm = g.gems[i];
      const d = dist(gm, p);
      if (d <= magR) gm.pull = true;
      if (gm.pull) {
        const pullSpeed = 520 + Math.max(0, 260 - d) * 1.4;
        const stepDist = pullSpeed * dt;
        if (d <= Math.max(26, stepDist)) {
          g.gems.splice(i, 1);
          emit('gem', p, { tier: gm.tier });
          gainXp(gm.xp);
          if (g.phase !== 'play') return;
        } else {
          const dx = p.x - gm.x, dy = p.y - gm.y;
          gm.x += (dx / d) * stepDist;
          gm.y += (dy / d) * stepDist;
        }
      }
    }

    for (let i = g.drops.length - 1; i >= 0; i--) {
      const item = g.drops[i];
      const d = dist(item, p);
      if (item.type === 'gold' && d <= magR) {
        const pullSpeed = 480 * dt;
        if (d <= Math.max(28, pullSpeed)) {
          g.goldEarned += item.value || 8;
          emit('gold', p, { value: item.value || 8 });
          g.drops.splice(i, 1);
        } else {
          item.x += ((p.x - item.x) / d) * pullSpeed;
          item.y += ((p.y - item.y) / d) * pullSpeed;
        }
        continue;
      }
      if (d > (item.type === 'chest' ? 58 : 64)) continue;
      if (item.type === 'potion' && p.potions >= 5) continue;
      g.drops.splice(i, 1);
      if (item.type === 'chest') {
        openChest();
        return;
      } else if (item.type === 'potion') {
        p.potions++;
        toast('체력 물약 +1');
      } else if (item.type === 'gold') {
        g.goldEarned += item.value || 8;
        emit('gold', p, { value: item.value || 8 });
      } else if (item.type === 'heal') {
        heal(p.maxHp * 0.32);
        toast('생명의 불씨 · 체력 회복');
      } else if (item.type === 'magnet') {
        for (const gm of g.gems) gm.pull = true;
        emit('magnet', p, {});
        toast('영혼 자석! 모든 경험치 흡수');
      } else if (item.type === 'bomb') {
        emit('nova', p, { r: 440 });
        toast('빙결 성유물! 주변 적 대폭발');
        for (const e of g.enemies) {
          if (e.hp > 0 && dist(e, p) < 580) hit(e, isBoss(e) ? 140 : 260, p, 2.0, { heavy: true, weapon: '빙결 성유물' });
        }
      }
    }
  }

  function checkLevel() {
    if (survivors) return;
    const cleared = seals.filter(s => s.done).length;
    if (cleared < p.level) return;
    const set = levels[p.level - 1];
    g.phase = 'upgrade';
    g.choices = set.map(([id, title, desc, icon]) => ({ id, title, desc, icon }));
    p.level++;
    p.maxHp += 12;
    heal(p.maxHp * 0.25);
    p.mp = p.maxMp;
  }

  function upgrade(id) {
    if (g.phase !== 'upgrade') return false;
    if (!survivors) {
      const choice = levels[p.level - 2].find(c => c[0] === id);
      if (!choice) return false;
      choice[4]();
      g.choices = [];
      g.phase = 'play';
      p.inv = 1;
      p.cd.fill(0);
      checkLevel();
      if (g.phase === 'play' && p.level === 4) {
        windup = null;
        g.shots.length = g.zones.length = 0;
        p.nextXp = 1;
        spawn(g.bossType, 1050, 700, -1, { name: g.bossName });
        toast('중앙 제단에서 ' + g.bossName + '이(가) 깨어납니다');
      }
      return true;
    }

    const choice = g.choices.find(c => c.id === id);
    if (!choice) return false;
    if (choice.kind === 'weapon') {
      const cur = weapons.find(w => w.id === choice.itemId);
      if (cur) cur.lv = Math.min(WEAPONS[cur.id].max, cur.lv + 1);
      else weapons.push({ id: choice.itemId, lv: 1, evolved: false, cd: 0.08, active: 0, phase: 0, soulBonus: 0 });
    } else if (choice.kind === 'passive') {
      const cur = passives.find(x => x.id === choice.itemId);
      if (cur) cur.lv = Math.min(PASSIVES[cur.id].max, cur.lv + 1);
      else passives.push({ id: choice.itemId, lv: 1 });
    } else if (choice.id === 'bonus:heal') {
      heal(p.maxHp * 0.35);
    } else if (choice.id === 'bonus:gold') {
      g.goldEarned += 45;
    }
    g.choices = [];
    g.phase = 'play';
    p.inv = Math.max(p.inv, 0.8);
    if (pendingLevelUps > 0) {
      pendingLevelUps--;
      openUpgradeModal();
    }
    return true;
  }

  function projectile(a, type, angle, speed, range, damage, extra = null) {
    const vx = Math.cos(angle) * speed, vy = Math.sin(angle) * speed * iso;
    g.shots.push({
      x: a.x, y: a.y, startX: a.x, startY: a.y, vx, vy, type,
      life: range / speed, maxLife: range / speed, damage, hits: [],
      pierce: extra?.pierce ?? (type === 'ice' && !survivors ? p.pierce : 0),
      freeze: extra?.freeze || 0,
      splash: extra?.splash || 0,
      evolved: !!(extra && extra.evolved),
      boomerang: !!(extra && extra.boomerang),
      hitCd: extra?.boomerang ? new Map() : null,
      spin: 0,
      r: extra?.r || 34,
      critBoost: extra?.critBoost || 0,
      critMult: extra?.critMult || 1.75,
      kb: extra?.kb, style: extra?.style, weapon: extra?.weapon || ''
    });
  }

  function zone(at, r, duration, damage, owner = null, style = null) {
    g.zones.push({ x: at.x, y: at.y, r, t: duration, duration, damage, owner, type: owner ? 'enemy' : 'ice', style: style || heroClass });
  }

  function cast(index, target = null) {
    if (p.cd[index] > 0) return false;
    if (!survivors && p.mp < p.cost[index]) { toast('마나가 부족합니다'); return false; }
    if (!survivors) p.mp -= p.cost[index];
    const cdScale = isClassicDefaultFrost ? 1 : getStats().cdMult;
    let skillCd = p.baseCd[index];
    if (index === 0 && survivors && heroClass === 'frost') {
      const lanceW = weapons.find(w => w.id === 'lance');
      if (lanceW) {
        const mult = lanceW.evolved ? 0.54 : [1.0, 0.88, 0.84, 0.74, 0.66][Math.min(4, Math.max(0, lanceW.lv - 1))];
        skillCd *= mult;
      }
    }
    p.cd[index] = skillCd * cdScale;
    if (index <= 2) {
      p.cast = 0.16;
      const directed = target && dist(p, target) > 1;
      emit('cast', p, { dx: directed ? target.x - p.x : p.dx, dy: directed ? target.y - p.y : p.dy, skill: index });
    }
    return true;
  }

  function releaseClassBasic(angle) {
    const bonusP = p.pierce;
    const lvScale = survivors ? (1 + (p.level - 1) * 0.06) : 1;
    const lanceMult = p.lance / 26;
    const extraProj = survivors ? getStats().bonusAmount : 0;
    if (clsDef.shot) {
      const shot = clsDef.shot, count = (shot.count || 1) + extraProj;
      const finisher = heroClass === 'monk' && ++punches === 3;
      if (finisher) punches = 0;
      const damage = Math.round(shot.damage * lvScale * lanceMult * (finisher ? 2 : 1));
      const spread = shot.spread || (count > 1 ? 0.13 : 0);
      for (let i = 0; i < count; i++) {
        const heading = angle + (i - (count - 1) / 2) * spread;
        projectile(p, shot.type, heading, shot.speed, finisher ? 425 : p.range, damage,
          { ...shot, style: heroClass, pierce: (shot.pierce || 0) + bonusP + (finisher ? 5 : 0) });
      }
      return;
    }
    if (heroClass === 'paladin') {
      // Wide golden holy slash wave
      const count = 1 + extraProj;
      const dmg = Math.round(36 * lvScale * lanceMult);
      for (let i = 0; i < count; i++) {
        const heading = angle + (i - (count - 1) / 2) * 0.22;
        projectile(p, 'holy', heading, 740, 380, dmg, { pierce: 4 + bonusP, r: 54, kb: 18 });
      }
      emit('swing', p, { id: 0, kind: 'holy', dx: Math.cos(angle), dy: Math.sin(angle) * iso, target: 'hero', r: 95 });
    } else if (heroClass === 'assassin') {
      // 3-dagger fan throw (+ extraProj from seal/gear)
      const count = 3 + extraProj;
      const dmg = Math.round(21 * lvScale * lanceMult);
      for (let i = 0; i < count; i++) {
        const off = (i - (count - 1) / 2) * 0.16;
        projectile(p, 'dagger', angle + off, 1080, 560, dmg, { pierce: 1 + bonusP, r: 28, critBoost: 0.12, critMult: 2.15, kb: 5 });
      }
    } else if (heroClass === 'pyro') {
      // Explosive fireball
      const count = 1 + extraProj;
      const dmg = Math.round(34 * lvScale * lanceMult);
      for (let i = 0; i < count; i++) {
        const heading = angle + (i - (count - 1) / 2) * 0.16;
        projectile(p, 'pyro', heading, 820, 580, dmg, { pierce: bonusP, splash: 95, r: 36, kb: 14 });
      }
    } else if (heroClass === 'wraith') {
      // 3-way abyssal wave bolts
      const count = 3 + extraProj;
      const dmg = Math.round(30 * lvScale * lanceMult);
      for (let i = 0; i < count; i++) {
        const off = (i - (count - 1) / 2) * 0.2;
        projectile(p, 'abyss', angle + off, 860, 620, dmg, { pierce: 2 + bonusP, r: 38, kb: 14 });
      }
    } else if (heroClass === 'valkyrie') {
      // Twin radiant celestial spears
      const count = 2 + extraProj;
      const dmg = Math.round(29 * lvScale * lanceMult);
      for (let i = 0; i < count; i++) {
        const off = (i - (count - 1) / 2) * 0.14;
        projectile(p, 'light', angle + off, 1120, 650, dmg, { pierce: 3 + bonusP, r: 34, freeze: 0.35, kb: 10 });
      }
    } else {
      // Frost Warden: in Survivors manual mode, mirror the upgraded Ice Lance weapon level & Replication Seal!
      const lanceW = survivors ? weapons.find(w => w.id === 'lance') : null;
      if (lanceW) {
        const evo = lanceW.evolved;
        const lvIdx = Math.min(4, Math.max(0, lanceW.lv - 1));
        const count = (evo ? 3 : [1, 1, 2, 2, 3][lvIdx]) + extraProj;
        const baseDmg = evo ? 52 : [26, 35, 38, 50, 62][lvIdx];
        const pierce = (evo ? 4 : [0, 0, 1, 1, 2][lvIdx]) + bonusP;
        const speed = evo ? 1060 : 925;
        const dmg = Math.round(baseDmg * lvScale * lanceMult);
        for (let i = 0; i < count; i++) {
          const off = (i - (count - 1) / 2) * 0.12;
          projectile(p, 'ice', angle + off, speed, p.range, dmg, {
            pierce, freeze: evo ? 0.7 : 0, evolved: evo, kb: evo ? 11 : 7,
            weapon: evo ? 'eternal_lance' : 'lance'
          });
        }
      } else {
        const count = 1 + extraProj;
        const dmg = Math.round(p.lance * lvScale);
        for (let i = 0; i < count; i++) {
          const off = (i - (count - 1) / 2) * 0.12;
          projectile(p, 'ice', angle + off, 925, p.range, dmg, { pierce: bonusP });
        }
      }
    }
  }

  function castClassQ() {
    const lvScale = survivors ? (1 + (p.level - 1) * 0.06) : 1;
    const rad = p.novaRadius;
    emit('nova', p, { r: rad, style: heroClass });
    if (clsDef.pulse) {
      const pulse = clsDef.pulse;
      let caught = 0;
      for (const foe of g.enemies) {
        if (foe.hp <= 0 || dist(foe, p) > rad + 20) continue;
        caught++;
        hit(foe, Math.round(pulse.damage * lvScale), p, pulse.stun + p.freeze - 2, { heavy: true, kb: pulse.kb });
      }
      switch (heroClass) {
        case 'ranger': p.hasteBuff = 2.5; break;
        case 'stormcaller':
        case 'oracle': {
          const storm = heroClass === 'stormcaller';
          for (const { e } of nearestEnemies(p, 575).slice(0, storm ? 4 : 2)) {
            boltAt(e, storm ? 70 : 95, (storm ? 65 : 97) * lvScale, .12);
          }
          break;
        }
        case 'reaper': if (caught) heal(Math.min(42, caught * 7)); break;
        case 'berserker': p.ambushBuff = 3; break;
        case 'geomancer': p.inv = Math.max(p.inv, 1.4); break;
        case 'alchemist': heal(p.maxHp * .18); break;
        case 'sentinel': g.shots = g.shots.filter(s => s.type !== 'fire' || dist(s, p) > rad); break;
        case 'bard': heal(p.maxHp * .1); p.hasteBuff = 3; break;
        case 'monk': punches = 2; break;
        case 'chronist': p.cd[2] = Math.max(0, p.cd[2] - 2); break;
        case 'chrono': p.cd[2] = Math.max(0, p.cd[2] - 2.2); break;
        case 'stormranger':
          for (const { e } of nearestEnemies(p, 620).slice(0, 3)) {
            boltAt(e, 86, 78 * lvScale, .1);
          }
          break;
        case 'necro': {
          // Detonate all active minions for massive necrotic AoE, then summon 2 fresh wraiths!
          const toBlow = g.minions.splice(0);
          for (const m of toBlow) {
            emit('spikes', m, { r: 175, style: 'necro' });
            for (const foe of g.enemies) {
              if (foe.hp > 0 && dist(foe, m) <= 185) {
                hit(foe, Math.round(135 * lvScale), m, 0.7, { heavy: true, kb: 26, weapon: 'q' });
              }
            }
          }
          summonMinion(p, false);
          summonMinion(p, false);
          break;
        }
        case 'gunslinger':
          for (let i = 0; i < 12; i++) {
            projectile(p, 'dagger', i * Math.PI / 6, 1080, 518, Math.round(42 * lvScale),
              { pierce: 3, style: heroClass });
          }
          break;
      }
      return;
    }
    const extraFreeze = p.freeze - 2;
    if (heroClass === 'paladin') {
      heal(p.maxHp * 0.15);
      for (const e of g.enemies) if (dist(e, p) <= rad + 26) hit(e, Math.round(105 * lvScale), p, 1.5 + extraFreeze, { heavy: true, kb: 34, weapon: 'q' });
    } else if (heroClass === 'assassin') {
      p.hasteBuff = 2.0;
      for (const e of g.enemies) if (dist(e, p) <= rad + 16) hit(e, Math.round(98 * lvScale), p, 0.6 + extraFreeze, { heavy: true, critBoost: 0.35, critMult: 2.2, kb: 20, weapon: 'q' });
    } else if (heroClass === 'pyro') {
      for (const e of g.enemies) if (dist(e, p) <= rad + 36) hit(e, Math.round(135 * lvScale), p, 0.4 + extraFreeze, { heavy: true, kb: 38, weapon: 'q' });
    } else if (heroClass === 'wraith') {
      for (const e of g.enemies) if (dist(e, p) <= rad + 42) hit(e, Math.round(145 * lvScale), p, 1.6 + extraFreeze, { heavy: true, kb: 40, weapon: 'q' });
    } else if (heroClass === 'valkyrie') {
      heal(p.maxHp * 0.20);
      for (const e of g.enemies) if (dist(e, p) <= rad + 44) hit(e, Math.round(135 * lvScale), p, 2.0 + extraFreeze, { heavy: true, kb: 32, weapon: 'q' });
    } else {
      for (const e of g.enemies) if (dist(e, p) <= rad + 22) hit(e, Math.round(93 * lvScale), p, p.freeze, { weapon: 'q' });
    }
  }

  function boltAt(at, r, damage, t) {
    g.pendingBolts.push({ x: at.x, y: at.y, r, damage: Math.round(damage), t });
  }

  function poolAt(at, r, duration, damage) {
    const dur = duration * (survivors ? getStats().durMult : 1);
    g.pools.push({ x: at.x, y: at.y, r, maxR: r, t: dur, duration: dur, tick: .22,
      damage: Math.round(damage), evolved: false, style: heroClass });
  }

  function signature(center, scale) {
    const r = p.spikeRadius;
    const mark = (pt, damage, delay, radius = r) => zone(pt, radius, delay, Math.round(damage * scale));
    const offset = (length, sideways = false) => {
      const pt = { x: center.x, y: center.y };
      const a = Math.atan2((center.y - p.y) / iso, center.x - p.x) + (sideways ? Math.PI / 2 : 0);
      move(pt, Math.cos(a), Math.sin(a) * iso, length);
      return pt;
    };
    switch (heroClass) {
      case 'ranger':
        mark(center, 126, .21);
        mark(offset(-132), 111, .09);
        mark(offset(132), 111, .33);
        break;
      case 'stormcaller':
        mark(center, 89, .18);
        for (let i = 1; i <= 3; i++) boltAt(center, r, 52 * scale, i * .21);
        break;
      case 'reaper':
        for (const { e } of nearestEnemies(center, r + 99)) {
          if (e.type !== 'boss') move(e, center.x - e.x, center.y - e.y, Math.min(105, dist(e, center)));
        }
        mark(center, 194, .34);
        break;
      case 'berserker':
        mark(center, 180, .28);
        for (const side of [-1, 1]) mark(offset(side * 158, true), 106, .41, r * .8);
        break;
      case 'tide':
        mark(center, 107, .18);
        mark(center, 96, .62, r * 1.45);
        break;
      case 'geomancer':
        for (let i = 0; i < 3; i++) mark(center, 91, .33 + i * .37);
        break;
      case 'alchemist':
        mark(center, 89, .21);
        poolAt(center, r, 5, 19 * scale);
        break;
      case 'sentinel':
        mark(center, 185, .22);
        p.inv = Math.max(p.inv, 1);
        break;
      case 'bard':
        mark(center, 151, .28);
        mark(p, 94, .28);
        break;
      case 'monk':
        for (let i = 0; i < 4; i++) mark(center, 45, .1 + i * .1);
        break;
      case 'druid':
        mark(center, 87, .22);
        for (const side of [-1, 0, 1]) poolAt(offset(side * r * 1.6, true), r, 3, 18 * scale);
        break;
      case 'chronist':
        mark(center, 84, .2);
        mark(center, 155, 1.2);
        break;
      case 'gunslinger': mark(center, 247, .09); break;
      case 'oracle':
        mark(center, 134, .28);
        for (const { e } of nearestEnemies(center, r * 2).slice(0, 3)) mark(e, 77, .6, r * .55);
        break;
      case 'necro':
        mark(center, 128, .25);
        poolAt(center, r * 1.15, 5.2, 24 * scale);
        break;
      case 'stormranger':
        mark(center, 118, .18);
        for (let i = 0; i < 4; i++) {
          const a = i * Math.PI * 0.5;
          const pt = { x: center.x + Math.cos(a) * 58, y: center.y + Math.sin(a) * 58 * iso };
          move(pt, 0, 0, 0);
          boltAt(pt, r * 0.85, 62 * scale, 0.1 + i * 0.14);
        }
        break;
      case 'chrono':
        for (const { e } of nearestEnemies(center, r + 135)) {
          if (!isBoss(e)) move(e, center.x - e.x, center.y - e.y, Math.min(130, dist(e, center)));
        }
        mark(center, 122, .22);
        mark(center, 196, 1.05, r * 1.12);
        break;
    }
  }

  function castClassE(target) {
    const lvScale = survivors ? (1 + (p.level - 1) * 0.06) : 1;
    const center = spikeCenter(target);
    if (clsDef.shot) {
      signature(center, lvScale);
    } else if (heroClass === 'wraith') {
      // Boss signature: 1 center + 4 outer abyssal marks!
      zone(center, p.spikeRadius, 0.34, Math.round(150 * lvScale), null, 'wraith');
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + 0.4;
        const pt = { x: center.x + Math.cos(a) * 145, y: center.y + Math.sin(a) * 145 * iso };
        move(pt, 0, 0, 0);
        zone(pt, 96, 0.52, Math.round(115 * lvScale), null, 'wraith');
      }
    } else if (heroClass === 'valkyrie') {
      // Triple celestial smite bolts + zone
      zone(center, p.spikeRadius * 1.15, 0.30, Math.round(175 * lvScale), null, 'valkyrie');
      emit('lightning', center, { r: 120, evolved: true });
      for (let i = 0; i < 2; i++) {
        const a = rand() * Math.PI * 2;
        g.pendingBolts.push({ x: center.x + Math.cos(a) * 85, y: center.y + Math.sin(a) * 85 * iso, r: 110, damage: Math.round(110 * lvScale), t: 0.16 * (i + 1) });
      }
    } else if (heroClass === 'pyro') {
      zone(center, p.spikeRadius * 1.2, 0.36, Math.round(215 * lvScale), null, 'pyro');
      if (survivors) g.pools.push({ x: center.x, y: center.y, r: 120, maxR: 130, t: 3.5, duration: 3.5, tick: 0.35, damage: Math.round(24 * lvScale), evolved: false, style: 'pyro' });
    } else if (heroClass === 'paladin') {
      zone(center, p.spikeRadius * 1.1, 0.32, Math.round(170 * lvScale), null, 'paladin');
      if (survivors) g.pools.push({ x: center.x, y: center.y, r: 115, maxR: 125, t: 3.2, duration: 3.2, tick: 0.38, damage: Math.round(20 * lvScale), evolved: false, style: 'paladin' });
    } else if (heroClass === 'assassin') {
      zone(center, p.spikeRadius, 0.24, Math.round(190 * lvScale), null, 'assassin');
    } else {
      zone(center, p.spikeRadius, 0.34, Math.round(165 * lvScale), null, 'frost');
    }
  }

  function nearestEnemies(at, maxRange = Infinity) {
    const list = [];
    for (const e of g.enemies) {
      if (e.hp <= 0) continue;
      const d = dist(e, at);
      if (d <= maxRange) list.push({ e, d });
    }
    list.sort((a, b) => a.d - b.d);
    return list;
  }

  function updateWeapons(dt, manualBasic = false) {
    const st = getStats();
    g.orbitals.length = 0;
    g.aura.active = false;

    for (let i = g.pendingBolts.length - 1; i >= 0; i--) {
      const b = g.pendingBolts[i];
      b.t -= dt;
      if (b.t <= 0) {
        g.pendingBolts.splice(i, 1);
        emit('lightning', b, { r: b.r, evolved: true, chain: true });
        for (const e of g.enemies) {
          if (e.hp > 0 && dist(e, b) <= b.r) hit(e, b.damage, b, 0.35, { heavy: true, kb: 16, weapon: 'storm_judgment' });
        }
      }
    }

    for (let i = g.pools.length - 1; i >= 0; i--) {
      const pool = g.pools[i];
      pool.t -= dt;
      pool.tick -= dt;
      if (pool.evolved) {
        const d = dist(pool, p);
        if (d > 24) {
          const pull = Math.min(d, 72 * dt);
          pool.x += ((p.x - pool.x) / d) * pull;
          pool.y += ((p.y - pool.y) / d) * pull;
        }
        pool.r = Math.min(pool.maxR, pool.r + 18 * dt);
      }
      if (pool.tick <= 0) {
        pool.tick = pool.evolved ? 0.34 : 0.44;
        for (const e of g.enemies) {
          if (e.hp > 0 && dist(e, pool) <= pool.r + 16) {
            hit(e, pool.damage, pool, pool.evolved ? 0.65 : 0.25, { kb: 4, weapon: pool.evolved ? 'absolute_zero' : 'glacier' });
          }
        }
      }
      if (pool.t <= 0) g.pools.splice(i, 1);
    }

    if (!survivors) return;

    for (const w of weapons) {
      w.cd = Math.max(0, w.cd - dt);

      if (w.id === 'lance') {
        // When user plays manual two-hand mode (and lance isn't evolved), let manual Attack button shine; evolved or auto-mode fires automatically!
        if (manualBasic && !w.evolved && heroClass === 'frost') continue;
        if (w.cd <= 0) {
          const evo = w.evolved;
          const lv = w.lv;
          const baseCd = evo ? 0.19 : [0.68, 0.56, 0.52, 0.44, 0.38][lv - 1];
          const count = (evo ? 2 : [1, 1, 2, 2, 3][lv - 1]) + st.bonusAmount;
          const dmg = evo ? 42 : [22, 30, 32, 42, 52][lv - 1];
          const pierce = evo ? 4 : [0, 0, 1, 1, 2][lv - 1];
          const targets = nearestEnemies(p, 620);
          const fallbackAngle = Math.atan2(p.dy / iso, p.dx);
          const first = targets[0]?.e;
          if (first) face(p, first.x - p.x, first.y - p.y);
          p.cast = 0.14;
          emit('cast', p, { dx: first ? first.x - p.x : p.dx, dy: first ? first.y - p.y : p.dy, skill: 0 });
          for (let i = 0; i < count; i++) {
            const tgt = targets[i % Math.max(1, targets.length)]?.e;
            const spread = count > 1 && targets.length <= 1 ? (i - (count - 1) * 0.5) * 0.14 : 0;
            const ang = tgt ? Math.atan2((tgt.y - p.y) / iso, tgt.x - p.x) + spread : fallbackAngle + spread;
            projectile(p, 'ice', ang, evo ? 1040 : 900, 620, dmg, {
              pierce, freeze: evo ? 0.7 : 0, evolved: evo, kb: evo ? 11 : 7
            });
          }
          w.cd = baseCd * st.cdMult;
        }
      } else if (w.id === 'orbit') {
        const evo = w.evolved;
        const lv = w.lv;
        if (evo) w.active = 1;
        else if (w.active > 0) {
          w.active = Math.max(0, w.active - dt);
          if (w.active === 0) w.cd = Math.max(0.8, (3.2 - lv * 0.25) * st.cdMult);
        } else if (w.cd <= 0) {
          w.active = (2.8 + lv * 0.45) * st.durMult;
        }
        if (w.active > 0) {
          const count = (evo ? 6 : [2, 3, 3, 4, 5][lv - 1]) + st.bonusAmount;
          const radius = evo ? 148 : 108 + lv * 8;
          const speed = evo ? 4.8 : 2.9 + lv * 0.35;
          const dmg = evo ? 38 : [16, 20, 26, 30, 38][lv - 1];
          w.phase += dt * speed;
          for (let i = 0; i < count; i++) {
            const a = w.phase + (Math.PI * 2 * i) / count;
            const ox = p.x + Math.cos(a) * radius;
            const oy = p.y + Math.sin(a) * radius * iso;
            g.orbitals.push({ x: ox, y: oy, r: evo ? 28 : 22, evolved: evo, angle: a });
            for (const e of g.enemies) {
              if (e.hp <= 0 || e.orbitCd > 0) continue;
              if (dist({ x: ox, y: oy }, e) <= (evo ? 44 : 36) + (isBoss(e) ? 24 : 0)) {
                e.orbitCd = evo ? 0.24 : 0.34;
                hit(e, dmg, { x: p.x, y: p.y }, evo ? 0.35 : 0, { kb: 16, weapon: evo ? 'eternal_orbit' : 'orbit' });
              }
            }
          }
        }
      } else if (w.id === 'aura') {
        const evo = w.evolved;
        const lv = w.lv;
        const radius = evo ? 195 : [118, 138, 148, 170, 185][lv - 1];
        const interval = (evo ? 0.34 : [0.58, 0.54, 0.46, 0.44, 0.40][lv - 1]) * st.cdMult;
        const dmg = (evo ? 32 * (1 + (w.soulBonus || 0)) : [11, 15, 19, 25, 32][lv - 1]);
        g.aura.active = true;
        g.aura.r = radius;
        g.aura.evolved = evo;
        g.aura.pulse = 1 - clamp(w.cd / Math.max(0.05, interval), 0, 1);
        if (w.cd <= 0) {
          w.cd = interval;
          for (const e of g.enemies) {
            if (e.hp > 0 && dist(e, p) <= radius + (isBoss(e) ? 22 : 12)) {
              hit(e, dmg, p, evo ? 0.35 : 0.18, { kb: evo ? 14 : 10, weapon: evo ? 'soul_eater' : 'aura' });
            }
          }
        }
      } else if (w.id === 'storm') {
        if (w.cd <= 0) {
          const evo = w.evolved;
          const lv = w.lv;
          const baseCd = evo ? 1.55 : [2.4, 2.2, 1.9, 1.8, 1.65][lv - 1];
          const count = (evo ? 5 : [1, 2, 2, 3, 5][lv - 1]) + st.bonusAmount;
          const dmg = evo ? 78 : [38, 44, 58, 66, 82][lv - 1];
          const radius = evo ? 115 : [78, 92, 96, 108, 114][lv - 1];
          const inRange = g.enemies.filter(e => e.hp > 0 && dist(e, p) <= 680);
          if (inRange.length > 0) {
            for (let i = 0; i < count; i++) {
              const target = inRange[Math.floor(rand() * inRange.length)];
              const at = { x: target.x, y: target.y };
              emit('lightning', at, { r: radius, evolved: evo });
              for (const e of g.enemies) {
                if (e.hp > 0 && dist(e, at) <= radius) {
                  hit(e, dmg, at, evo ? 0.45 : 0, { heavy: true, kb: 14, weapon: evo ? 'storm_judgment' : 'storm' });
                }
              }
              if (evo) {
                g.pendingBolts.push({ x: at.x + (rand() - 0.5) * 48, y: at.y + (rand() - 0.5) * 35, r: radius * 1.15, damage: dmg * 0.9, t: 0.18 });
              }
            }
            w.cd = baseCd * st.cdMult;
          } else {
            w.cd = 0.25;
          }
        }
      } else if (w.id === 'glacier') {
        if (w.cd <= 0) {
          const evo = w.evolved;
          const lv = w.lv;
          const baseCd = evo ? 2.4 : [3.4, 3.2, 2.9, 2.7, 2.5][lv - 1];
          const count = (evo ? 4 : [1, 2, 2, 3, 4][lv - 1]) + st.bonusAmount;
          const radius = evo ? 128 : [82, 96, 102, 116, 126][lv - 1];
          const dur = (evo ? 4.4 : [2.6, 2.8, 3.4, 3.6, 4.0][lv - 1]) * st.durMult;
          const dmg = evo ? 30 : [13, 16, 21, 24, 31][lv - 1];
          const inRange = g.enemies.filter(e => e.hp > 0 && dist(e, p) <= 600);
          for (let i = 0; i < count; i++) {
            let at;
            if (inRange.length > 0) {
              const tgt = inRange[Math.floor(rand() * inRange.length)];
              at = { x: tgt.x + (rand() - 0.5) * 45, y: tgt.y + (rand() - 0.5) * 34 };
            } else {
              const a = rand() * Math.PI * 2, d = 140 + rand() * 140;
              at = { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d * iso };
            }
            move(at, 0, 0, 0);
            g.pools.push({ x: at.x, y: at.y, r: radius, maxR: radius * 1.38, t: dur, duration: dur, tick: 0.05, damage: dmg, evolved: evo });
          }
          emit('glacier', p, { evolved: evo });
          w.cd = baseCd * st.cdMult;
        }
      } else if (w.id === 'scythe') {
        if (w.cd <= 0) {
          const evo = w.evolved;
          const lv = w.lv;
          const baseCd = evo ? 1.35 : [2.1, 1.95, 1.85, 1.65, 1.5][lv - 1];
          const count = (evo ? 3 : [1, 1, 2, 2, 3][lv - 1]) + st.bonusAmount;
          const dmg = evo ? 74 : [30, 40, 44, 58, 68][lv - 1];
          const targets = nearestEnemies(p, 680);
          const baseAng = targets[0] ? Math.atan2((targets[0].e.y - p.y) / iso, targets[0].e.x - p.x) : Math.atan2(p.dy / iso, p.dx);
          for (let i = 0; i < count; i++) {
            const ang = baseAng + (i - (count - 1) * 0.5) * 0.36;
            projectile(p, 'scythe', ang, evo ? 680 : 610, evo ? 1150 : 960, dmg, {
              pierce: 999, boomerang: true, evolved: evo,
              r: evo ? 56 : 38 + lv * 3,
              critBoost: evo ? 0.35 : (lv >= 5 ? 0.15 : 0),
              critMult: evo ? 2.3 : 1.9,
              kb: evo ? 22 : 13
            });
          }
          emit('swing', p, { id: 0, kind: 'scythe', dx: Math.cos(baseAng), dy: Math.sin(baseAng) * iso, target: 'hero', r: 80 });
          w.cd = baseCd * st.cdMult;
        }
      }
    }
  }

  function pickRingPoint(minD = 500, maxD = 760, forwardBias = false) {
    const moveLen = Math.hypot(p.vx, p.vy / iso);
    const baseAngle = forwardBias && moveLen > 10 ? Math.atan2(p.vy / iso, p.vx) : rand() * Math.PI * 2;
    for (let attempt = 0; attempt < 20; attempt++) {
      const ang = forwardBias && attempt < 8 ? baseAngle + (rand() - 0.5) * 1.4 : rand() * Math.PI * 2;
      const d = minD + rand() * (maxD - minD);
      const x = p.x + Math.cos(ang) * d;
      const y = p.y + Math.sin(ang) * d * iso;
      if (isInside(x, y)) return { x, y };
    }
    if(region.seals){
      const candidates=boundary.map(([x,y])=>({x:1050+(x-1050)*.82,y:700+(y-700)*.82}));
      candidates.sort((a,b)=>dist(b,p)-dist(a,p));
      return candidates[Math.floor(rand()*3)];
    }
    const anchors = grand
      ? [[-160, 560], [160, 120], [1050, -60], [1980, 120], [2320, 560], [1860, 1320], [240, 1320], [1050, 1460]]
      : [[420, 620], [560, 440], [1050, 320], [1560, 440], [1700, 620], [1480, 1020], [640, 1020], [1050, 1080]];
    anchors.sort((a, b) => dist({ x: b[0], y: b[1] }, p) - dist({ x: a[0], y: a[1] }, p));
    const pick = anchors[Math.floor(rand() * 3)];
    return { x: pick[0], y: pick[1] };
  }

  // Sculpted HD horde cap keeps wet reflections & 60fps smooth on mobile while feeling intense!
  const MAX_ACTIVE_ENEMIES = 76;
  let spawnTimer = 0.25;
  const spawnedElites = new Set();
  let nextEndlessElite = 690;

  function waveProfile(timeSec) {
    const m = Math.floor(timeSec / 60);
    if (m === 0) return { cap: 16, interval: 0.72, batch: 2, pool: ['skeleton'] };
    if (m === 1) return { cap: 24, interval: 0.60, batch: 2, pool: ['skeleton', 'bat', 'bat'] };
    if (m === 2) return { cap: 34, interval: 0.52, batch: 3, pool: ['skeleton', 'bat', 'ghoul'] };
    if (m === 3) return { cap: 42, interval: 0.46, batch: 3, pool: ['bat', 'ghoul', 'skeleton', 'ghoul'] };
    if (m === 4) return { cap: 50, interval: 0.42, batch: 3, pool: ['ghoul', 'acolyte', 'bat'] };
    if (m === 5) return { cap: 58, interval: 0.38, batch: 4, pool: ['acolyte', 'ghoul', 'brute'] };
    if (m === 6) return { cap: 64, interval: 0.35, batch: 4, pool: ['brute', 'ghoul', 'acolyte', 'bat'] };
    if (m === 7) return { cap: 70, interval: 0.32, batch: 4, pool: ['bat', 'bat', 'brute', 'acolyte'] };
    if (m === 8) return { cap: 74, interval: 0.30, batch: 4, pool: ['brute', 'acolyte', 'ghoul', 'skeleton'] };
    return { cap: MAX_ACTIVE_ENEMIES, interval: 0.28, batch: 5, pool: ['brute', 'acolyte', 'ghoul', 'bat', 'skeleton'] };
  }

  function updateDirector(dt) {
    if (!survivors) return;
    const prevWave = g.wave;
    g.wave = Math.floor(g.time / 60) + 1;
    if (g.wave > prevWave && g.wave <= 10) {
      toast(`웨이브 ${g.wave} · 어둠이 더 짙어집니다`);
    }

    /** @type {Array<[number,string,string]>} */
    const eliteSchedule = [
      [120, 'guard', '엘리트 봉인 수호병'],
      [300, 'mage', '엘리트 화염 대사제'],
      [480, 'brute', '엘리트 철갑 거수']
    ];
    for (const [sec, type, label] of eliteSchedule) {
      if (g.time >= sec && !spawnedElites.has(sec)) {
        spawnedElites.add(sec);
        const at = pickRingPoint(460, 660, true);
        spawn(type, at.x, at.y, 0, { elite: true, name: label });
        toast(`${label} 출현!`);
      }
    }

    if (g.time >= 600 && !g.bossSpawned) {
      g.bossSpawned = true;
      g.shots = g.shots.filter(s => s.type !== 'fire');
      spawn(g.bossType, 1050, 700, -1, { name: g.bossName });
      toast('10분 돌파! 중앙 제단에서 ' + g.bossName + '이(가) 깨어납니다');
    }

    if (g.endless && g.time >= nextEndlessElite) {
      nextEndlessElite += 90;
      const types = ['guard', 'mage', 'brute'];
      const type = types[Math.floor(rand() * types.length)];
      const at = pickRingPoint(480, 680, true);
      spawn(type, at.x, at.y, 0, { elite: true, name: '무한 심연의 엘리트' });
      toast('심연의 엘리트가 출현했습니다!');
    }

    const relocateDist = grand ? 1150 : 860;
    for (const e of g.enemies) {
      if (e.hp > 0 && !e.elite && !isBoss(e) && dist(e, p) > relocateDist) {
        const at = pickRingPoint(500, 740, true);
        e.x = at.x; e.y = at.y;
      }
    }

    const prof = waveProfile(g.time);
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnTimer = prof.interval;
      const room = Math.min(prof.cap, MAX_ACTIVE_ENEMIES) - g.enemies.length;
      const count = Math.min(prof.batch, Math.max(0, room));
      for (let i = 0; i < count; i++) {
        const type = prof.pool[Math.floor(rand() * prof.pool.length)];
        const at = pickRingPoint(480, 740, false);
        spawn(type, at.x, at.y, 0);
      }
    }
  }

  g.spawnWaveNow = (type, count = 1, extra = null) => {
    const out = [];
    for (let i = 0; i < count; i++) {
      const at = pickRingPoint(280, 560, false);
      out.push(spawn(type, at.x, at.y, 0, extra));
    }
    return out;
  };
  g.spawnBossNow = (overrideType = null) => {
    const type = overrideType || g.bossType;
    const name = type === 'lich' ? '서리 여제' : type === 'overlord' ? '심연의 대군주' : '망령 군주';
    g.bossSpawned = true;
    return spawn(type, 1050, 700, -1, { name });
  };

  function castUltimate() {
    if (p.ult < p.ultMax || g.phase !== 'play') return false;
    p.ult = 0;
    g.ultUses++;
    p.inv = Math.max(p.inv, 1.5);
    p.cast = 0.25;
    const lvScale = survivors ? (1 + (p.level - 1) * 0.08) : 1.15;
    const uDef = ULTIMATES[heroClass] || { name: '궁극기' };
    emit('ult', p, { style: heroClass, name: uDef.name, r: 420 });
    toast('★ 궁극기 발동: ' + uDef.name + '! ★');

    if (heroClass === 'chrono' || heroClass === 'chronist') {
      // 5.0-second FULL TIME STOP: freezes all enemies, enemy projectiles, boss casts, and stage hazards!
      g.timeStop = 5.0;
      p.hasteBuff = Math.max(p.hasteBuff, 5.0);
      p.cd[1] = 0; p.cd[2] = 0;
      emit('timestop', p, { duration: 5.0, style: heroClass });
      for (const e of g.enemies) {
        if (e.hp > 0 && dist(e, p) <= 520) hit(e, Math.round(145 * lvScale), p, 5.0, { heavy: true, kb: 4, weapon: 'ult' });
      }
      return true;
    }

    if (heroClass === 'necro') {
      while (g.minions.length < 4) summonMinion(p, true);
      for (const m of g.minions) { m.life = 36; m.damage = 48; }
      heal(p.maxHp * 0.25);
      emit('nova', p, { r: 380, style: 'necro' });
      for (const e of g.enemies) {
        if (e.hp > 0 && dist(e, p) <= 390) hit(e, Math.round(230 * lvScale), p, 1.4, { heavy: true, kb: 36, weapon: 'ult' });
      }
      return true;
    }

    if (heroClass === 'stormranger') {
      for (let i = 0; i < 24; i++) {
        projectile(p, 'light', (Math.PI * 2 * i) / 24, 1520, 820, Math.round(64 * lvScale), { pierce: 6, r: 34, style: 'stormranger', critBoost: 0.35, weapon: 'ult' });
      }
      for (const { e } of nearestEnemies(p, 740).slice(0, 8)) {
        boltAt(e, 115, 130 * lvScale, 0.08 + rand() * 0.32);
      }
      return true;
    }

    if (heroClass === 'frost') {
      emit('nova', p, { r: 460, style: 'frost' });
      for (const e of g.enemies) {
        if (e.hp > 0 && dist(e, p) <= 460) hit(e, Math.round(210 * lvScale), p, 3.5, { heavy: true, kb: 30, weapon: 'ult' });
      }
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        const pt = { x: p.x + Math.cos(a) * 195, y: p.y + Math.sin(a) * 195 * iso };
        move(pt, 0, 0, 0);
        zone(pt, 145, 0.18 + i * 0.08, Math.round(180 * lvScale), null, 'frost');
      }
      return true;
    }

    if (heroClass === 'paladin') {
      heal(p.maxHp * 0.40);
      p.inv = Math.max(p.inv, 3.0);
      emit('nova', p, { r: 420, style: 'paladin' });
      for (const e of g.enemies) {
        if (e.hp > 0 && dist(e, p) <= 420) hit(e, Math.round(240 * lvScale), p, 2.2, { heavy: true, kb: 44, weapon: 'ult' });
      }
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI * 0.5;
        const pt = { x: p.x + Math.cos(a) * 165, y: p.y + Math.sin(a) * 165 * iso };
        move(pt, 0, 0, 0);
        zone(pt, 135, 0.22, Math.round(190 * lvScale), null, 'paladin');
      }
      return true;
    }

    if (heroClass === 'assassin') {
      p.ambushBuff = 4.0;
      p.hasteBuff = 4.0;
      for (let i = 0; i < 18; i++) {
        projectile(p, 'dagger', (Math.PI * 2 * i) / 18, 1260, 680, Math.round(78 * lvScale), { pierce: 5, r: 34, critBoost: 0.65, critMult: 2.4, style: 'assassin' });
      }
      emit('nova', p, { r: 300, style: 'assassin' });
      for (const e of g.enemies) {
        if (e.hp > 0 && dist(e, p) <= 300) hit(e, Math.round(165 * lvScale), p, 0.8, { heavy: true, critBoost: 0.7, weapon: 'ult' });
      }
      return true;
    }

    if (heroClass === 'pyro') {
      const targets = nearestEnemies(p, 650);
      for (let i = 0; i < 7; i++) {
        const tgt = targets[i % Math.max(1, targets.length)]?.e;
        const a = (Math.PI * 2 * i) / 7;
        const pt = tgt ? { x: tgt.x, y: tgt.y } : { x: p.x + Math.cos(a) * 210, y: p.y + Math.sin(a) * 210 * iso };
        move(pt, 0, 0, 0);
        zone(pt, 175, 0.16 + i * 0.11, Math.round(230 * lvScale), null, 'pyro');
        poolAt(pt, 130, 4.5, 32 * lvScale);
      }
      return true;
    }

    if (heroClass === 'wraith') {
      heal(p.maxHp * 0.25);
      for (let i = 0; i < 16; i++) {
        projectile(p, 'abyss', (Math.PI * 2 * i) / 16, 940, 720, Math.round(74 * lvScale), { pierce: 6, r: 42, style: 'wraith' });
      }
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        const pt = { x: p.x + Math.cos(a) * 210, y: p.y + Math.sin(a) * 210 * iso };
        move(pt, 0, 0, 0);
        zone(pt, 130, 0.22 + i * 0.08, Math.round(175 * lvScale), null, 'wraith');
      }
      return true;
    }

    if (heroClass === 'valkyrie') {
      heal(p.maxHp * 0.35);
      emit('nova', p, { r: 480, style: 'valkyrie' });
      for (const e of g.enemies) {
        if (e.hp > 0 && dist(e, p) <= 480) hit(e, Math.round(235 * lvScale), p, 2.5, { heavy: true, kb: 38, weapon: 'ult' });
      }
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        const pt = { x: p.x + Math.cos(a) * 200, y: p.y + Math.sin(a) * 200 * iso };
        move(pt, 0, 0, 0);
        boltAt(pt, 125, 135 * lvScale, 0.1 + i * 0.07);
      }
      return true;
    }

    // Dedicated signature ultimates for all 13 Dec 26 adventurer classes
    emit('nova', p, { r: 410, style: heroClass });
    for (const e of g.enemies) {
      if (e.hp > 0 && dist(e, p) <= 410) {
        hit(e, Math.round(220 * lvScale), p, heroClass === 'druid' ? 4.0 : 1.6, { heavy: true, kb: 32, weapon: 'ult' });
      }
    }
    if (heroClass === 'sentinel' || heroClass === 'geomancer') {
      p.inv = Math.max(p.inv, 3.5);
      g.shots = g.shots.filter(s => s.type !== 'fire');
    } else if (heroClass === 'bard' || heroClass === 'alchemist' || heroClass === 'druid' || heroClass === 'reaper') {
      heal(p.maxHp * 0.35);
      if (heroClass === 'bard') p.hasteBuff = 5.0;
    } else if (heroClass === 'berserker' || heroClass === 'gunslinger') {
      p.ambushBuff = 4.5;
    }
    if (heroClass === 'reaper' || heroClass === 'oracle') {
      for (let i = 0; i < 8; i++) {
        projectile(p, 'scythe', (Math.PI * 2 * i) / 8, 650, 1080, Math.round(78 * lvScale), { pierce: 999, boomerang: true, evolved: true, r: 52, style: heroClass });
      }
    } else if (heroClass === 'stormcaller' || heroClass === 'ranger') {
      for (const { e } of nearestEnemies(p, 720).slice(0, 8)) boltAt(e, 110, 135 * lvScale, 0.1 + rand() * 0.28);
    } else if (heroClass === 'gunslinger' || heroClass === 'monk') {
      for (let i = 0; i < 16; i++) {
        projectile(p, heroClass === 'monk' ? 'holy' : 'dagger', (Math.PI * 2 * i) / 16, 1280, 680, Math.round(68 * lvScale), { pierce: 5, r: 42, style: heroClass });
      }
    } else if (heroClass === 'alchemist' || heroClass === 'druid') {
      for (let i = 0; i < 5; i++) {
        const a = (Math.PI * 2 * i) / 5;
        const pt = { x: p.x + Math.cos(a) * 190, y: p.y + Math.sin(a) * 190 * iso };
        move(pt, 0, 0, 0);
        poolAt(pt, 135, 5.0, 34 * lvScale);
      }
    }
    return true;
  }
  g.castUltimate = castUltimate;

  function updateMinions(dt) {
    if (heroClass === 'necro') {
      necroSummonCd -= dt;
      if (necroSummonCd <= 0 && g.minions.length < 4) {
        summonMinion(p, false);
        necroSummonCd = 4.5;
      }
    }
    for (let i = g.minions.length - 1; i >= 0; i--) {
      const m = g.minions[i];
      m.life -= dt;
      if (m.life <= 0) { g.minions.splice(i, 1); continue; }
      m.attackCd = Math.max(0, m.attackCd - dt);
      m.swing = Math.max(0, m.swing - dt);
      m.moving = false;
      const targets = nearestEnemies(m, 560);
      const tgt = targets[0]?.e;
      if (tgt) {
        const d = dist(m, tgt);
        face(m, tgt.x - m.x, tgt.y - m.y);
        if (d > 48) {
          move(m, m.dx, m.dy, 230 * dt);
          m.moving = true;
        }
        if (d <= 68 && m.attackCd <= 0) {
          m.attackCd = 0.72;
          m.swing = 0.25;
          emit('swing', m, { id: m.id, kind: 'scythe', dx: m.dx, dy: m.dy, target: 'minion', r: 58 });
          hit(tgt, m.damage * (survivors ? 1 + (p.level - 1) * 0.08 : 1), m, 0.15, { kb: 12, weapon: 'minion' });
        }
      } else {
        const dP = dist(m, p);
        if (dP > 110) {
          face(m, p.x - m.x, p.y - m.y);
          move(m, m.dx, m.dy, 210 * dt);
          m.moving = true;
        }
      }
    }
  }

  const strideLag = t => t * Math.max(0, 1 - t / 0.1) ** 3;
  function walk(dt, mx, my) {
    const length = Math.hypot(mx, my / iso);
    if (length) {
      if (mx * p.vx + my * p.vy / (iso * iso) < 0) p.stride = 0;
      const boost = p.hasteBuff > 0 ? 1.28 : 1;
      const speed = p.moveSpeed * boost * (1 + (strideLag(p.stride) - strideLag(p.stride + dt)) / dt);
      p.stride += dt;
      p.vx = speed * mx / length;
      p.vy = speed * my / length;
    } else {
      p.stride = 0;
      const speed = Math.hypot(p.vx, p.vy / iso);
      const brake = speed ? Math.max(0, 1 - 5400 * dt / speed) : 0;
      p.vx *= brake;
      p.vy *= brake;
    }
    const amount = Math.hypot(p.vx, p.vy / iso) * dt;
    if (amount) move(p, p.vx, p.vy, amount);
  }

  function player(dt, input) {
    const { mx = 0, my = 0, ax = p.x, ay = p.y } = input;
    const aim = { x: ax, y: ay };
    p.cd.forEach((v, i) => { p.cd[i] = Math.max(0, v - dt); });
    p.mp = Math.min(p.maxMp, p.mp + 4 * dt);
    p.hit = Math.max(0, p.hit - dt);
    p.cast = Math.max(0, p.cast - dt);
    p.inv = Math.max(0, p.inv - dt);
    if (p.rewindHealCd > 0) p.rewindHealCd = Math.max(0, p.rewindHealCd - dt);
    if (p.hasteBuff > 0) p.hasteBuff = Math.max(0, p.hasteBuff - dt);
    if (p.ambushBuff > 0) p.ambushBuff = Math.max(0, p.ambushBuff - dt);
    if (g.comboTimer > 0) {
      g.comboTimer = Math.max(0, g.comboTimer - dt);
      if (g.comboTimer === 0) g.combo = 0;
    }
    if (g.enemies.length > 0 && p.ult < p.ultMax) {
      p.ult = Math.min(p.ultMax, p.ult + 0.55 * dt);
    }

    const st = getStats();
    if (st.regen > 0 && p.hp > 0 && p.hp < p.maxHp) {
      p.hp = Math.min(p.maxHp, p.hp + st.regen * dt);
    }

    if (dist(aim, p) > 1 && (!survivors || input.fire || input.e)) face(p, ax - p.x, ay - p.y);
    else if (mx || my) face(p, mx, my);

    if (input.r && !p.cd[4]) {
      if (!p.potions) toast('남은 물약이 없습니다');
      else if (p.hp >= p.maxHp) toast('체력이 가득 찼습니다');
      else if (cast(4)) { p.potions--; heal(p.maxHp * 0.45); }
    }

    if (input.space && cast(3)) {
      const origin = { x: p.x, y: p.y };
      p.dash = heroClass === 'valkyrie' || heroClass === 'wraith' ? 0.21 : 0.17;
      p.inv = Math.max(p.inv, survivors ? 0.48 : (p.longDash ? 0.56 : 0.36));
      if (heroClass === 'assassin') p.ambushBuff = 1.5;
      switch (heroClass) {
        case 'ranger':
        case 'monk': p.cd[0] = 0; break;
        case 'stormcaller': boltAt(origin, 130, 78, .18); break;
        case 'tide':
          emit('nova', origin, { r: 150, style: heroClass });
          for (const e of g.enemies) if (dist(e, origin) <= 150) hit(e, 47, origin, .45, { kb: 32 });
          break;
        case 'geomancer': zone(origin, 162, .48, 85); break;
        case 'alchemist': poolAt(origin, 103, 2, 15); break;
        case 'bard': p.cd[1] = Math.max(0, p.cd[1] - 1); break;
        case 'druid': heal(6); break;
        case 'chronist':
          for (const i of [1, 2]) p.cd[i] = Math.max(0, p.cd[i] - .6);
          break;
        case 'gunslinger': p.ambushBuff = 1; break;
        case 'oracle': p.inv = Math.max(p.inv, .8 + (p.longDash ? .2 : 0)); break;
        case 'necro': summonMinion(origin, false); break;
        case 'stormranger': {
          const tgt = nearestEnemies(origin, 720)[0]?.e;
          const fireAng = tgt ? Math.atan2((tgt.y - origin.y) / iso, tgt.x - origin.x) : Math.atan2(p.dy / iso, p.dx);
          for (let i = -1; i <= 1; i++) {
            projectile(p, 'light', fireAng + i * 0.16, 1480, 760, 32, { pierce: 3, r: 28, style: 'stormranger', weapon: 'dash' });
          }
          break;
        }
        case 'chrono':
          p.inv = Math.max(p.inv, 0.85 + (p.longDash ? 0.2 : 0));
          for (const i of [1, 2]) p.cd[i] = Math.max(0, p.cd[i] - 0.8);
          if (p.rewindHealCd <= 0 && p.hp < p.maxHp) {
            heal(p.maxHp * 0.12);
            p.rewindHealCd = 6.0;
          }
          break;
      }
      const moving = mx || my;
      p.dashX = moving ? mx : p.dx;
      p.dashY = moving ? my : p.dy;
      emit('dash', p, { dx: p.dashX, dy: p.dashY, r: 170, style: heroClass });
      if (heroClass === 'pyro') {
        emit('nova', origin, { r: 135, style: 'pyro' });
        for (const e of g.enemies) if (e.hp > 0 && dist(e, origin) <= 145) hit(e, 65, origin, 0, { heavy: true, kb: 22 });
      }
    }

    const lastX = p.x, lastY = p.y;
    if (p.dash > 0) {
      p.vx = p.vy = p.stride = 0;
      const dashSpd = clsDef.dashSpeed ?? (heroClass === 'valkyrie' ? 1220 : heroClass === 'assassin' ? 1160 : 1000);
      move(p, p.dashX, p.dashY, dashSpd * Math.min(dt, p.dash));
      if (heroClass === 'paladin' || heroClass === 'berserker' || heroClass === 'sentinel') {
        for (const e of g.enemies) {
          if (e.hp > 0 && e.orbitCd <= 0 && dist(e, p) <= 68) {
            e.orbitCd = 0.25;
            hit(e, 55, p, 0.5, { heavy: true, kb: 32 });
          }
        }
      }
      p.dash = Math.max(0, p.dash - dt);
    } else {
      walk(dt, mx, my);
    }
    p.moving = Math.hypot(p.x - lastX, p.y - lastY) > 0.001;

    // Two-hand active skills (Q, E, Primary Fire, Ultimate) work in BOTH Classic and Survivors modes!
    if (input.ult && p.ult >= p.ultMax) castUltimate();
    if (g.phase === 'won') return;
    if (input.q && cast(1)) castClassQ();
    if (g.phase === 'won') return;
    if (input.e && cast(2, input.spikeAim ?? aim)) castClassE(input.spikeAim ?? aim);

    if (input.fire && !windup && cast(0, aim)) {
      windup = { t: 0.055, aim: dist(p, aim) > 6 ? aim : null, angle: Math.atan2(p.dy / iso, p.dx) };
    }
    if (windup && (windup.t -= dt) <= 0) {
      const target = windup.aim;
      const angle = target && dist(p, target) > 1
        ? Math.atan2((target.y - p.y) / iso, target.x - p.x) : windup.angle;
      releaseClassBasic(angle);
      windup = null;
    }

    updateMinions(dt);
    updateWeapons(dt, Boolean(input.manualBasic));
    collect(dt);
  }

  function startCast(e, delay, kind) {
    e.cast = delay;
    e.castDuration = delay;
    e.kind = kind;
    if (kind === 'melee') {
      const center = { x: e.x, y: e.y };
      move(center, e.dx, e.dy, 48);
      zone(center, 63, delay, 18 + e.seal * 2, e);
    } else if (kind === 'slam' || kind === 'frost_nova') {
      zone(e, kind === 'frost_nova' ? 225 : 174, delay, kind === 'frost_nova' ? 48 : 52, e, e.type);
    } else if (kind === 'lava_eruption') {
      zone(e, 195, delay, 56, e, 'overlord');
      for (let i = 0; i < 4; i++) {
        const a = e.attack * 0.9 + i * Math.PI * 0.5;
        const pt = { x: e.x + 250 * Math.cos(a), y: e.y + 250 * iso * Math.sin(a) };
        if (isInside(pt.x, pt.y)) zone(pt, 105, delay + 0.3, 40, e, 'overlord');
      }
    } else if (kind === 'ice_prison') {
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 + e.attack * 0.4;
        const pt = { x: p.x + 150 * Math.cos(a), y: p.y + 150 * iso * Math.sin(a) };
        if (isInside(pt.x, pt.y)) zone(pt, 78, delay, 38, e, 'lich');
      }
    } else if (kind === 'meteor_rain') {
      zone(p, 118, delay, 48, e, 'overlord');
      const count = e.enraged ? 7 : 5;
      for (let i = 0; i < count; i++) {
        const a = rand() * Math.PI * 2, r = 110 + rand() * 210;
        const pt = { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r * iso };
        if (isInside(pt.x, pt.y)) zone(pt, 96, delay + 0.15 * i, 42, e, 'overlord');
      }
    } else if (kind === 'mark') {
      zone(p, 120, delay, 46, e);
      for (let i = 0; i < 4; i++) {
        const a = e.attack * 0.7 + i * Math.PI / 2;
        const target = { x: p.x + 232 * Math.cos(a), y: p.y + 232 * iso * Math.sin(a) };
        if (isInside(target.x, target.y)) zone(target, 88, delay + 0.28, 34, e);
      }
    }
  }

  function release(e) {
    const kind = e.kind;
    const boss = isBoss(e);
    const aim = Math.atan2(e.dy / iso, e.dx);
    const ranged = kind === 'bolt' || kind === 'ring' || kind === 'fan' || kind === 'blizzard_fan' || kind === 'flame_sweep';
    emit(ranged ? 'fire' : 'swing', e, { id: e.id, kind, dx: e.dx, dy: e.dy, target: e.type, r: kind === 'slam' ? 174 : 65 });
    if (kind === 'bolt') projectile(e, 'fire', aim, survivors ? 235 : 262, 755, survivors ? 16 : 22 + e.seal * 2);
    if (kind === 'ring') {
      const count = e.enraged ? 16 : 12;
      for (let i = 0; i < count; i++) projectile(e, 'fire', aim + 2 * Math.PI * i / count, 255, 940, 31);
    }
    if (kind === 'fan') {
      for (let i = -2; i <= 2; i++) projectile(e, 'fire', aim + i * 0.22, 345, 910, 32);
    }
    if (kind === 'blizzard_fan') {
      const spread = e.enraged ? 4 : 3;
      for (let i = -spread; i <= spread; i++) {
        projectile(e, 'fire', aim + i * 0.17, 360, 960, 30, { style: 'lich' });
      }
    }
    if (kind === 'flame_sweep') {
      const count = e.enraged ? 18 : 14;
      for (let i = 0; i < count; i++) {
        projectile(e, 'fire', aim + (2 * Math.PI * i) / count, 295, 980, 35, { style: 'overlord' });
      }
    }
    e.cd = boss ? (e.enraged ? 0.68 : 1.14) : kind === 'bolt' ? (survivors ? 2.9 : 2.3) : 1.18;
  }

  function enemy(e, dt) {
    e.hit = Math.max(0, e.hit - dt);
    e.frozen = Math.max(0, e.frozen - dt);
    if (e.orbitCd > 0) e.orbitCd = Math.max(0, e.orbitCd - dt);
    if (e.touchCd > 0) e.touchCd = Math.max(0, e.touchCd - dt);
    e.moving = false;
    const boss = isBoss(e), mage = e.type === 'mage' || e.type === 'acolyte';
    if (e.hp <= 0) return;
    if (g.timeStop > 0) return;
    const impulse = Math.hypot(e.pushX, e.pushY);
    if (impulse > 0.02) {
      const decay = Math.exp(-19 * dt);
      if (!e.cast) move(e, e.pushX, e.pushY * iso, impulse * (1 - decay));
      e.pushX *= decay;
      e.pushY *= decay;
    }
    if (e.frozen > 0 && !boss) return;
    const d = dist(e, p);
    if (!boss && !survivors) {
      if (d > (grand ? 920 : 680)) e.active = false;
      if (d < (mage ? 410 : 350)) e.active = true;
    }
    if (e.cast > 0) {
      e.cast = Math.max(0, e.cast - dt);
      if (!e.cast) release(e);
      return;
    }
    if (!e.active) {
      const home = { x: e.homeX, y: e.homeY };
      if (dist(home, e) > 3) {
        face(e, home.x - e.x, home.y - e.y);
        move(e, e.dx, e.dy, 90 * dt);
        e.moving = true;
      }
      return;
    }
    face(e, p.x - e.x, p.y - e.y);
    e.cd = Math.max(0, e.cd - dt);
    if (boss && !e.enraged && e.hp <= e.maxHp / 2) {
      e.enraged = true;
      toast((e.name || g.bossName) + '이(가) 격노합니다!');
    }

    if (survivors) {
      const contactR = boss ? 62 : e.type === 'brute' ? 46 : e.elite ? 46 : 36;
      if (d <= contactR && e.touchCd <= 0) {
        const dmgBase = boss ? 30 : e.elite ? 22 : e.type === 'brute' ? 18 : e.type === 'ghoul' ? 12 : e.type === 'bat' ? 8 : 10;
        const waveScale = 1 + Math.floor(g.time / 120) * 0.12;
        hurt(Math.round(dmgBase * waveScale));
        e.touchCd = 0.5;
        if (g.phase !== 'play') return;
      }
    }

    if (!e.cd) {
      if (boss && d < 680) {
        let kind;
        if (e.type === 'lich') {
          kind = ['blizzard_fan', 'ice_prison', 'frost_nova', 'blizzard_fan', 'ice_prison'][e.attack++ % 5];
        } else if (e.type === 'overlord') {
          kind = ['meteor_rain', 'flame_sweep', 'lava_eruption', 'meteor_rain', 'flame_sweep'][e.attack++ % 5];
        } else {
          kind = ['mark', 'fan', d < 190 ? 'slam' : 'ring', 'mark', 'ring'][e.attack++ % 5];
        }
        const baseDelay = (kind === 'fan' || kind === 'blizzard_fan') ? 0.65 : 0.97;
        startCast(e, baseDelay * (e.enraged ? 0.86 : 1), kind);
        return;
      }
      if (!survivors && !boss && d <= (mage ? 390 : 78)) {
        startCast(e, mage ? 0.77 : 0.59, mage ? 'bolt' : 'melee');
        return;
      }
      if (survivors && mage && d <= 430 && g.shots.length < 36) {
        startCast(e, 0.82, 'bolt');
        return;
      }
    }

    let speed;
    if (survivors) {
      speed = boss ? (e.enraged ? 188 : 155)
        : e.type === 'bat' ? 168
        : e.type === 'ghoul' ? 148
        : e.type === 'brute' ? 98
        : e.type === 'acolyte' ? 96
        : e.type === 'mage' ? 104
        : e.type === 'guard' ? 126
        : 112;
      if (e.elite) speed *= 1.08;
    } else {
      speed = boss ? (e.enraged ? 192 : 157) : mage ? 93 : 121 + e.seal * 9;
    }
    const stopDist = boss ? 96 : (mage ? (survivors ? 220 : 294) : (survivors ? 22 : 54));
    if (d > stopDist) {
      move(e, e.dx, e.dy, dt * speed * (e.frozen > 0 ? 0.45 : 1));
      e.moving = true;
    }
  }

  function resolvePair(a, b) {
    const isPlayer = b === p;
    const baseGap = isPlayer
      ? (isBoss(a) ? 65 : a.type === 'brute' ? 46 : 42)
      : (survivors ? ((a.type === 'brute' || b.type === 'brute' || a.elite || b.elite) ? 54 : 38) : 61);
    const gap = baseGap - dist(a, b);
    if (gap <= 0 || !b.hp) return;
    const dx = a.x - b.x || 0.01, dy = a.y - b.y;
    const anchorA = a.cast || a.frozen;
    const anchorB = isPlayer || b.cast || b.frozen;
    if (!anchorA) move(a, dx, dy, gap * (anchorB ? 1 : 0.5));
    if (!anchorB) move(b, -dx, -dy, gap * (anchorA ? 1 : 0.5));
  }

  const sepGrid = new Map();
  function separate() {
    const n = g.enemies.length;
    if (n <= 20) {
      for (let i = 0; i < n; i++) {
        const a = g.enemies[i];
        if (!a.hp) continue;
        for (let j = i + 1; j <= n; j++) resolvePair(a, g.enemies[j] || p);
      }
      return;
    }

    const cellSize = 72;
    sepGrid.clear();
    for (let i = 0; i < n; i++) {
      const a = g.enemies[i];
      if (!a.hp) continue;
      const cx = Math.floor(a.x / cellSize), cy = Math.floor((a.y / iso) / cellSize);
      const key = ((cx + 2048) << 12) | (cy + 2048);
      let bucket = sepGrid.get(key);
      if (!bucket) { bucket = []; sepGrid.set(key, bucket); }
      bucket.push(i);
    }
    for (let i = 0; i < n; i++) {
      const a = g.enemies[i];
      if (!a.hp) continue;
      const cx = Math.floor(a.x / cellSize), cy = Math.floor((a.y / iso) / cellSize);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const bucket = sepGrid.get(((cx + ox + 2048) << 12) | (cy + oy + 2048));
          if (!bucket) continue;
          for (let k = 0; k < bucket.length; k++) {
            const j = bucket[k];
            if (j <= i) continue;
            resolvePair(a, g.enemies[j]);
          }
        }
      }
      resolvePair(a, p);
    }
  }

  function resolve(dt) {
    for (const z of g.zones) {
      if (g.timeStop > 0 && z.owner) continue;
      z.t -= dt;
      if (z.t > 0 || z.owner?.hp === 0) continue;
      if (z.owner) {
        if (dist(p, z) <= z.r) hurt(z.damage);
      } else {
        emit('spikes', z, { r: z.r, style: z.style || heroClass });
        const freezeDur = z.style === 'pyro' ? 0.35 : z.style === 'assassin' ? 0.5 : 1.15;
        const critBoost = z.style === 'assassin' ? 0.55 : 0;
        for (const e of g.enemies) if (dist(e, z) <= z.r + 20) hit(e, z.damage, z, freezeDur, { heavy: true, critBoost, critMult: 2.25, weapon: 'e' });
      }
      if (g.phase !== 'play') return;
    }
    g.zones = g.zones.filter(z => z.t > 0 && z.owner?.hp !== 0);

    for (const s of g.shots) {
      if (g.timeStop > 0 && s.type === 'fire') continue;
      const travel = Math.min(s.life, dt);
      if (s.boomerang) {
        s.spin += dt * 15;
        const progress = 1 - s.life / s.maxLife;
        if (progress > 0.36) {
          const dx = p.x - s.x, dy = (p.y - s.y) / iso;
          const d = Math.hypot(dx, dy) || 1;
          const accel = (s.evolved ? 1850 : 1520) * dt;
          s.vx += (dx / d) * accel;
          s.vy += (dy / d) * accel * iso;
          const spd = Math.hypot(s.vx, s.vy / iso);
          const maxSpd = s.evolved ? 790 : 690;
          if (spd > maxSpd) { s.vx *= maxSpd / spd; s.vy *= maxSpd / spd; }
          if (progress > 0.52 && d < 36) s.life = 0;
        }
        if (s.hitCd) {
          for (const [eid, rem] of s.hitCd) {
            if (rem - dt <= 0) s.hitCd.delete(eid);
            else s.hitCd.set(eid, rem - dt);
          }
        }
      }
      s.x += s.vx * travel;
      s.y += s.vy * travel;
      s.life -= dt;
      if (s.type === 'fire') {
        if (dist(s, p) < 27) {
          s.life = 0;
          hurt(s.damage);
        }
      } else {
        for (const e of g.enemies) {
          if (!e.hp) continue;
          if (s.boomerang) {
            if (s.hitCd.has(e.id)) continue;
          } else if (s.hits.includes(e.id)) continue;
          const hitR = (s.r || 34) + (isBoss(e) ? 18 : 0);
          if (dist(s, e) > hitR) continue;
          hit(e, s.damage, s, s.freeze || 0, {
            critBoost: s.critBoost, critMult: s.critMult, kb: s.kb,
            weapon: s.weapon || (s.type === 'scythe' ? (s.evolved ? 'judgment_scythe' : 'scythe') : (s.evolved ? 'eternal_lance' : s.type))
          });
          if (s.splash > 0) {
            emit('hit', s, { id: e.id, heavy: true, boosted: false, dirX: 0, dirY: 0 });
            for (const other of g.enemies) {
              if (other.id !== e.id && other.hp > 0 && dist(s, other) <= s.splash) {
                hit(other, Math.round(s.damage * 0.55), s, 0, { kb: 10, weapon: s.weapon || s.type });
              }
            }
          }
          if (!survivors) {
            p.mp = Math.min(p.maxMp, p.mp + 3);
            if (p.drain) heal(p.drain, false);
          }
          if (s.boomerang) {
            s.hitCd.set(e.id, 0.30);
          } else {
            s.hits.push(e.id);
            const maxPierce = s.pierce ?? p.pierce;
            if (s.hits.length > maxPierce) { s.life = 0; break; }
          }
        }
      }
      if (g.phase !== 'play') return;
    }
    g.shots = g.shots.filter(s => s.life > 0);
  }

  function updateSites(dt) {
    if (g.timeStop > 0 && realm !== 'grove') return;
    for (const site of sites) {
      site.t = Math.max(0,site.t-dt);
      if(site.t>0)continue;
      if(realm==='grove'){
        if(dist(site,p)>site.r || (p.hp>=p.maxHp && (survivors||p.mp>=p.maxMp)))continue;
        heal(p.maxHp*.22);
        p.mp=Math.min(p.mp+35,p.maxMp);
        site.t=21;
        emit('nova',site,{r:site.r,style:'druid'});
      }else if(realm==='crypt'){
        // Frost geyser erupts: freezes & damages both sides
        site.t=6.5;
        if(dist(site,p)<site.r)hurt(26);
        if(g.phase!=='play')return;
        for(const e of g.enemies){
          if(dist(e,site)<=site.r)hit(e,105,site,1.6,{weapon:'빙결 간헐천'});
          if(g.phase!=='play')return;
        }
        if(dist(site,p)<980)emit('spikes',site,{r:site.r,style:'frost'});
      }else{
        site.t=6;
        if(dist(site,p)<site.r)hurt(realm==='sanctum'?36:32);
        if(g.phase!=='play')return;
        for(const e of g.enemies){
          if(dist(e,site)<=site.r)hit(e,realm==='sanctum'?130:115,site,.18);
          if(g.phase!=='play')return;
        }
        if(dist(site,p)<940)emit('spikes',site,{r:site.r,style:'pyro'});
      }
    }
  }

  function step(dt, input = {}) {
    if (g.phase !== 'play' || !(dt > 0)) return;
    g.time += dt;
    if (g.timeStop > 0) {
      g.timeStop = Math.max(0, g.timeStop - dt);
      if (g.timeStop === 0) {
        // Detonate accumulated temporal echo damage when time resumes!
        for (const e of g.enemies) {
          if (e.hp > 0 && e.timeEchoDmg > 0) {
            const echo = e.timeEchoDmg;
            e.timeEchoDmg = 0;
            hit(e, echo, p, 0.5, { heavy: true, kb: 18, weapon: 'time_echo' });
          }
        }
        emit('nova', p, { r: 340, style: heroClass });
        toast('시간이 다시 흐릅니다 · 시간 메아리 폭발!');
      }
    }
    player(dt, input);
    if(g.phase==='play' && sites.length)updateSites(dt);
    if (g.phase === 'play') {
      if (g.timeStop <= 0) updateDirector(dt);
      for (const e of g.enemies) {
        enemy(e, dt);
        if (g.phase !== 'play') break;
      }
      if (g.phase === 'play') {
        separate();
        resolve(dt);
      }
    }
    g.enemies = g.enemies.filter(e => e.hp > 0);
    if (g.phase === 'play') checkLevel();
  }

  return g;
}

createGame.CLASSES = CLASSES;
createGame.ULTIMATES = ULTIMATES;
createGame.REALMS = REALMS;
createGame.CLASS_IDS = CLASS_IDS;
createGame.BASE_UNLOCKED = BASE_UNLOCKED;
createGame.CLASSIC_BOUNDARY = CLASSIC_BOUNDARY;
createGame.GRAND_BOUNDARY = GRAND_BOUNDARY;
createGame.POWERUPS = POWERUPS;
createGame.WEAPONS = WEAPONS;
createGame.PASSIVES = PASSIVES;
createGame.WEAPON_IDS = WEAPON_IDS;
createGame.PASSIVE_IDS = PASSIVE_IDS;
createGame.GEAR_SLOTS = GEAR_SLOTS;
createGame.GEAR_SLOT_IDS = GEAR_SLOT_IDS;
createGame.RARITIES = RARITIES;
createGame.RARITY_IDS = RARITY_IDS;
createGame.GEAR_AFFIXES = GEAR_AFFIXES;
createGame.MONSTER_CODEX = MONSTER_CODEX;
createGame.ACHIEVEMENTS = ACHIEVEMENTS;
createGame.powerupCost = powerupCost;
createGame.createMeta = createMeta;
createGame.unlockClass = unlockClass;
createGame.checkUnlocks = checkUnlocks;
createGame.buyPowerup = buyPowerup;
createGame.refundPowerups = refundPowerups;
createGame.generateGear = generateGear;
createGame.gearUpgradeCost = gearUpgradeCost;
createGame.effectiveGearStats = effectiveGearStats;
createGame.getGearBonuses = getGearBonuses;
createGame.equipGear = equipGear;
createGame.unequipGear = unequipGear;
createGame.upgradeGear = upgradeGear;
createGame.salvageGear = salvageGear;
createGame.salvageByRarity = salvageByRarity;
createGame.getAchievementsStatus = getAchievementsStatus;
createGame.claimAchievement = claimAchievement;
