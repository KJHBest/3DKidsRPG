// 월드 목록(순서 = 해금 순서). load()는 해당 월드 모듈만 지연 로딩한다.
export const WORLDS = [
  { id: 'meadow', name: '초록 초원마을', icon: 'leaf', color: 0x7ed957 },
  { id: 'park', name: '반짝 놀이공원', icon: 'park', color: 0xff7ab8, free: true }, // free: 처음부터 열려 있다
  { id: 'desert', name: '황금 사막', icon: 'sun', color: 0xffc45c },
  { id: 'snow', name: '반짝 설원', icon: 'snow', color: 0xa8e4ff },
  { id: 'amazon', name: '신비한 아마존', icon: 'palm', color: 0x2fb46a },
  { id: 'volcano', name: '두근두근 화산', icon: 'volcano', color: 0xff6b3d },
  { id: 'castle', name: '달빛 성곽', icon: 'castle', color: 0x9d86e8 },
  { id: 'sky', name: '무지개 별나라', icon: 'star', color: 0xff9fd6 },
];
export const loadWorld = async (id) => (await import(`./${id}.js`)).default;
