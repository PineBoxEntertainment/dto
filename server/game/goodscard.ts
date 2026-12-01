import type {AttachmentHost} from './types/physicalCards.js';
import type {PlayingType} from '../types/cards.js';
import type Player = require('./player.js');
import PlayingTypes = require('./Constants/PlayingTypes.js');
import HeartsCard = require('./heartscard.js');
import DrawCard = require('./drawcard.js');

class GoodsCard extends HeartsCard {
    canAttach(player: Player, card: AttachmentHost, playingType?: PlayingType) {
        if(!super.canAttach(player, card, playingType)) {
            return false;
        }

        if(this.isTotem()) {
            return card.isLocationCard() && card.controller.equals(player) &&
                player.getDudesAtLocation(card.gamelocation, dude => !dude.booted && dude.hasKeyword('shaman')).length > 0;
        }

        if(this.isImprovement()) {
            return card.getType() === 'deed' || card.getType() === 'outfit';
        }

        if(!(card instanceof DrawCard) || card.getType() !== 'dude') {
            return false;
        }

        if(this.isGadget() && playingType === PlayingTypes.Shoppin) {
            if(!('canPerformSkillOn' in card) || typeof card.canPerformSkillOn !== 'function') {
                throw new TypeError('An inventor requires a skill check');
            }
            if(!card.canPerformSkillOn(this) || card.cannotInventGadgets()) {
                return false;
            }
        }

        return true;
    }
}

export = GoodsCard;
