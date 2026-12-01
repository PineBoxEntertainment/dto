import type Player = require('../../player.js');
import type { EngineCardData } from '../../types/physicalCards.js';
import DudeCard = require('../../dudecard.js');
class XiaodanLi extends DudeCard {
    static code = '09006';
    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData);
        this.startingSize = 0;
    }
}
export = XiaodanLi;
