// 게임 속 대사를 모두 모아 tools/voice/lines.json 을 만든다: node tools/voice/lines.mjs [--check]
// --check: 파일을 바꾸지 않고, 대사가 바뀌었는지와 아직 음성이 없는 대사 수만 알려 준다.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { open } from '../browser.mjs';
import { voiceKey } from '../../src/audio/voiceKey.js';

const here = (f) => new URL(f, import.meta.url);
const { voices, cast, say } = JSON.parse(readFileSync(here('cast.json'), 'utf8'));

/** 페이지 안에서: 월드를 하나씩 지어 말하는 것들을 모은다 */
async function collect() {
  const game = window.__game;
  const { BOSS_NAME, PHASES } = await import('./src/worlds/castle/boss/rules.js');
  const { STORY, NARRATOR } = await import('./src/ui/MapScreen.js');
  const out = STORY.map(([, html]) => ({
    world: 'intro',
    who: NARRATOR,
    text: html.replace(/<br>/g, ' ').replace(/<[^>]+>/g, ''),
  }));
  for (const { id } of game.WORLDS) {
    await game.test.load(id);
    for (const { o } of game.level.entities) {
      if (Array.isArray(o?.lines) && o.name) for (const text of o.lines) out.push({ world: id, who: o.name, text });
      else if (typeof o?.text === 'string') out.push({ world: id, who: '표지판', text: o.text });
    }
  }
  for (const p of PHASES) out.push({ world: 'castle', who: BOSS_NAME, text: p.line });
  return { out, boss: BOSS_NAME };
}
/** 대왕이 그때그때 하는 말은 코드 안에 있다 */
function bossLines() {
  const found = [];
  for (const f of ['King', 'Attacks', 'Look']) {
    const code = readFileSync(here(`../../src/worlds/castle/boss/${f}.js`), 'utf8');
    for (const [, s] of code.matchAll(/_say\(game, '([^']+)'\)/g)) found.push(s);
    for (const [, list] of code.matchAll(/speech\(BOSS_NAME, \[([^\]]*)\]/g))
      for (const [, s] of list.matchAll(/'([^']+)'/g)) found.push(s);
  }
  return found;
}
/** 읽기 좋게: 물결표·기호를 빼고 빗금은 쉼표로 */
const clean = (t) =>
  (say[t] ?? t)
    .replace(/\s*\/\s*/g, ', ')
    .replace(/[~♪★☆]/g, '')
    .replace(/\s*·\s*/g, ', ')
    .replace(/['"]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const b = await open({ w: 320, h: 180, q: 'low' });
const { out, boss } = await b.page.evaluate(collect);
await b.close();
for (const text of bossLines()) out.push({ world: 'castle', who: boss, text });

const lines = new Map();
const nobody = new Set();
for (const { world, who, text } of out) {
  const role = cast[`${world}:${who}`] ?? cast[who];
  if (!role) nobody.add(`${world}:${who}`);
  const [, voice, shift = '0'] = (role ?? 'girl').match(/^(\w+?)([+-]\d+)?$/);
  if (!voices[voice]) throw new Error(`${who}: 모르는 목소리 ${voice}`);
  const key = voiceKey(who, text);
  if (!lines.has(key)) lines.set(key, { key, world, who, voice, pitch: voices[voice].pitch + +shift, tune: +shift, text, say: clean(text) });
}
const list = [...lines.values()];
const json = JSON.stringify(list, null, 1) + '\n';
const old = existsSync(here('lines.json')) ? readFileSync(here('lines.json'), 'utf8') : '';
const made = list.filter((l) => existsSync(here(`../../assets/voice/${l.key}.mp3`))).length;
const letters = list.reduce((n, l) => n + l.say.length, 0);
console.log(`대사 ${list.length}줄, ${letters}자, 말하는 이 ${new Set(list.map((l) => l.who)).size}. 음성 있음 ${made}, 없음 ${list.length - made}`);
if (nobody.size) console.log('배역이 없어 girl로 둠:', [...nobody].join(', '));
if (process.argv.includes('--check')) {
  if (old !== json) console.log('대사가 바뀜: node tools/voice/lines.mjs 를 실행할 것');
  process.exit(old === json && made === list.length ? 0 : 1);
}
writeFileSync(here('lines.json'), json);
