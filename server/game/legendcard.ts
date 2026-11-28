import type DrawCardType = require('./drawcard.js');
import type Player = require('./player.js');
import DrawCard = require('./drawcard.js');

class LegendCard extends DrawCard {
    get controller() {
        return this.owner;
    }

    isUnique() {
        return true;
    }

    canAttach(player: Player, targetCard: DrawCardType) {
        return targetCard.getType() === 'outfit' && 
            this.owner.equals(player) && 
            !targetCard.attachments.some((attachment: DrawCardType) => attachment.getType() === 'legend');
    }
}

export = LegendCard;
