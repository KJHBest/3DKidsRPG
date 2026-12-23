/** 음색: [파형, 배음비율, 배음크기, 어택, 감쇠(초), 필터(Hz 배수)] */
export const VOICES = {
  musicbox: {
    t: 'sine',
    h: [
      [1, 1],
      [4, 0.28],
      [6.8, 0.08],
    ],
    a: 0.003,
    d: 1.3,
    v: 0.3,
  },
  bell: {
    t: 'sine',
    h: [
      [1, 1],
      [2.76, 0.3],
      [5.4, 0.12],
    ],
    a: 0.003,
    d: 1.9,
    v: 0.24,
  },
  marimba: {
    t: 'sine',
    h: [
      [1, 1],
      [4, 0.35],
    ],
    a: 0.002,
    d: 0.42,
    v: 0.42,
  },
  pluck: {
    t: 'triangle',
    h: [
      [1, 1],
      [2, 0.3],
    ],
    a: 0.003,
    d: 0.38,
    v: 0.3,
  },
  oud: {
    t: 'sawtooth',
    h: [
      [1, 0.6],
      [2.005, 0.22],
    ],
    a: 0.004,
    d: 0.55,
    v: 0.24,
    lp: 5,
  },
  harpsi: {
    t: 'sawtooth',
    h: [
      [1, 0.5],
      [2, 0.3],
      [4, 0.12],
    ],
    a: 0.002,
    d: 0.7,
    v: 0.17,
    lp: 7,
  },
  flute: {
    t: 'triangle',
    h: [
      [1, 1],
      [2, 0.16],
    ],
    a: 0.035,
    d: 0.3,
    v: 0.27,
    hold: true,
    vib: 5,
  },
  brass: {
    t: 'sawtooth',
    h: [
      [1, 0.55],
      [1.004, 0.45],
    ],
    a: 0.025,
    d: 0.16,
    v: 0.17,
    hold: true,
    lp: 4,
  },
  soft: {
    t: 'sine',
    h: [
      [1, 1],
      [2, 0.2],
    ],
    a: 0.02,
    d: 0.9,
    v: 0.45,
  },
  // 회전목마 오르간: 파이프 배음 + 살랑이는 떨림
  organ: {
    t: 'sine',
    h: [
      [1, 1],
      [2, 0.42],
      [3, 0.16],
      [4, 0.2],
      [8, 0.05],
    ],
    a: 0.012,
    d: 0.12,
    v: 0.2,
    hold: true,
    vib: 6,
  },
  // 쿵짝짝의 '짝': 짧은 오르간 화음
  reed: {
    t: 'triangle',
    h: [
      [1, 1],
      [2, 0.35],
      [4, 0.1],
    ],
    a: 0.008,
    d: 0.2,
    v: 0.13,
  },
  pulse: {
    t: 'square',
    h: [
      [1, 0.5],
      [1.006, 0.35],
    ],
    a: 0.004,
    d: 0.1,
    v: 0.13,
    hold: true,
    lp: 5,
  },
  saw: {
    t: 'sawtooth',
    h: [
      [1, 0.6],
      [0.5, 0.4],
    ],
    a: 0.005,
    d: 0.28,
    v: 0.3,
    lp: 3,
  },
};
// 드럼: 8분음표 칸별 [k 킥, s 스네어, h 하이햇, c 콩가, j 방울]
export const KITS = {
  none: '',
  skip: 'k h s h k k s h',
  maqsum: 'k s h s k h s h',
  sleigh: 'j . j j j . j j',
  conga: 'k c . c k . c c',
  march: 'k h s h k h s s',
  waltz: 'k . h . h .',
  drive: 'k h s k k h s h',
  carousel: 'k . t . t .',
  arcade: 'k h s h k k s h',
};

/** 조용한 판에서 멜로디를 대신 맡는 음색 */
export const SOFT_LEAD = {
  flute: 'musicbox',
  oud: 'flute',
  bell: 'musicbox',
  marimba: 'flute',
  brass: 'flute',
  harpsi: 'musicbox',
  musicbox: 'flute',
  organ: 'musicbox',
  pulse: 'marimba',
};
/**
 * 멜로디 한 바퀴마다 바뀌는 편곡. 오래 있어도 같은 판이 이어지지 않는다.
 * lead: 멜로디 크기, soft: 부드러운 음색으로, arp: 분산화음(0 없음, 1 엇박, 2 전부), harmony: 화음 멜로디, drum/bass: 크기, fill: 마디 끝 장식 북, up: 조 올림(반음)
 */
export const MOODS = [
  { lead: 0.9, arp: 1, drum: 0.7, bass: 0.9, pad: 1 },
  { lead: 1, arp: 2, drum: 1, bass: 1, pad: 1, fill: true },
  { lead: 0.8, soft: true, arp: 1, drum: 0, bass: 0.7, pad: 1.35 },
  { lead: 1, arp: 2, harmony: true, drum: 1, bass: 1, pad: 1, fill: true, up: 2 },
  { lead: 0.9, arp: 1, harmony: true, drum: 0.55, bass: 0.9, pad: 1.15 },
  { lead: 0.85, soft: true, arp: 2, drum: 0.45, bass: 0.8, pad: 1.2, fill: true },
];
