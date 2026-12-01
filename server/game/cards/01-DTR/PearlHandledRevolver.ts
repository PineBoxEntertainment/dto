import type Player = require('../../player.js');
import type { EngineCardData } from '../../types/physicalCards.js';
import GoodsCard = require('../../goodscard.js');
class PearlHandledRevolver extends GoodsCard {
    static code = '01087';
    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData, { providesStudBonus: true });
    }
}
export = PearlHandledRevolver;
