/** 화산 월드 색표. 보라 바위(지배색) + 청록 온천·수정(보조색) + 주황 용암(포인트색) */
export const C = {
  // 길과 바위
  path: 0xe6c8cc,
  pathEdge: 0xb892b0,
  ash: 0x8c74a8,
  ashWarm: 0xa5789a,
  basalt: 0x7a64a8,
  basaltDark: 0x57488e,
  deep: 0x453a7a,
  char: 0x3f3354,
  // 불과 쇠
  hot: 0xc04a58,
  ember: 0xf0763e,
  copper: 0xd0825a,
  copperDark: 0x9c5550,
  brass: 0xe8b04e,
  iron: 0x5a5f8c,
  ironLight: 0x8f97c4,
  lava: 0xff7a26,
  lavaHot: 0xffc850,
  // 나무와 천
  wood: 0xa06a58,
  woodDark: 0x6e4854,
  cream: 0xffe6cc,
  coral: 0xff8a66,
  pink: 0xff8fb0,
  // 물·얼음·수정
  mint: 0x58e6bd,
  mintTop: 0xd6fff0,
  mintDark: 0x2fa996,
  teal: 0x35c4c4,
  ice: 0x9fe2ff,
  iceTop: 0xf2fdff,
  violet: 0xb77af0,
  violetTop: 0xf0d6ff,
  violetDark: 0x6a3fae,
};

/** 식어서 어두운 용암(보기 좋게 슬라임이 잘 보이는 색) */
export const LAVA = { type: 'lava', shallow: 0xd8562a, deep: 0x8e2438, foam: 0xffb04a };
/** 민트빛 온천물 */
export const SPRING = { type: 'water', shallow: 0x8ff5e0, deep: 0x2fb8c0, foam: 0xf4fffb, opacity: 0.86 };
