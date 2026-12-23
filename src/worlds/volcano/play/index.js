// 화산섬에만 있는 놀거리를 놓는 도구. b.toy 와 똑같이 play.이름({ x, z, ... }) 로 쓴다.
import { DragonEgg } from './egg.js';
import { StarForge } from './forge.js';
import { GeyserJet, LavaBubble } from './jets.js';
import { FreezeFall } from './freezeFall.js';
import { DuckLift } from './duckLift.js';
import { MamaVolcano } from './mama.js';

export function makePlay(b) {
  const { kit } = b.toy;
  const of = (Cls) => (o) => {
    kit.boot();
    return kit.add(new Cls(kit, kit.at(o)));
  };
  return {
    /** 용 알: 불로 데우면 금이 가고 아기 용이 깨어난다 */
    egg: of(DragonEgg),
    /** 거대 모루: 위에서 쾅쾅 뛰면 쇳덩이가 별이 된다 */
    forge: of(StarForge),
    /** 간헐천: 올라서면 부글부글… 하늘로 푸슝! */
    jet: of(GeyserJet),
    /** 용암 방울: 밟으면 퐁 터지며 통 튀어 오른다 */
    bubble: of(LavaBubble),
    /** 용암 폭포: 얼음으로 얼리면 계단이 된다 */
    freezeFall: of(FreezeFall),
    /** 온천 밸브: 돌리면 물기둥이 고무 오리를 밀어 올린다 */
    duckLift: of(DuckLift),
    /** 엄마 화산: 발가락을 간지럽히면 까르르 웃는다 */
    mama: of(MamaVolcano),
  };
}
