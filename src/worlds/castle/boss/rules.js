// 먹구름 대왕의 규칙: 갑옷을 맞는 속성으로 세 번 벗긴다 → 어지러워한다 → 콩 박치기 한 번 = 하트 하나 → 셋이면 화해
export const BOSS_NAME = '심술 먹구름 대왕';
export const HP = 3;
export const ARMOR = 3;
export const PHASES = [
  {
    need: 'fire',
    name: '얼음 갑옷',
    tint: 0xc9e4ff,
    light: 0x5cbcff, // 무대와 등 뒤를 물들이는 빛
    wave: 0xbfeeff,
    line: '흥! 내 얼음 갑옷은 절대 안 녹아!',
    hint: '얼음 갑옷이야! 불의 코인을 먹고 불꽃을 쏘자!',
  },
  {
    need: 'water',
    name: '불꽃 망토',
    tint: 0xffc3b0,
    light: 0xff7a2a, // 무대와 등 뒤를 물들이는 빛
    wave: 0xff9a4a,
    line: '앗 차차! 이번엔 활활 불꽃 망토다!',
    hint: '불꽃 망토야! 물의 코인을 먹고 물방울을 쏘자!',
  },
  {
    need: 'ice',
    name: '출렁 방울 몸',
    tint: 0x9fd6ff,
    light: 0x2fd8c0, // 무대와 등 뒤를 물들이는 빛
    wave: 0x6fc8ff,
    line: '으으… 출렁출렁 방울 몸은 못 잡을걸!',
    hint: '출렁 방울 몸이야! 얼음 코인을 먹고 꽁꽁 얼리자!',
  },
];
