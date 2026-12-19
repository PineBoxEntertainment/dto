import type DudeCard = require('./dudecard.js');
import type {AttachmentHost} from './types/physicalCards.js';
import type {PlayingType} from '../types/cards.js';
import type Player = require('./player.js');
import type {EngineCardData} from './types/physicalCards.js';
import AbilityDsl = require('./abilitydsl.js');
import PlayingTypes = require('./Constants/PlayingTypes.js');
import HeartsCard = require('./heartscard.js');

class SpellCard extends HeartsCard {
    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData);
        this.canTrade = false;
        if(this.isTotem()) {
            this.persistentEffect({
                match: this,
                effect: AbilityDsl.effects.canUseControllerAbilities(this, () => true),
                fromTrait: false
            });
        }
    }

    canAttach(player: Player, card: AttachmentHost, playingType?: PlayingType, ignoreTotemPlantingRequirements = false) {
        if(!super.canAttach(player, card, undefined)) {
            return false;
        }
        if(card.getType() === 'dude') {
            if(this.isTotem()) {
                return card.canAttachTotems(this);
            }
            if(!('canPerformSkillOn' in card) || typeof card.canPerformSkillOn !== 'function') {
                throw new TypeError('A spell caster requires a skill check');
            }
            return card.canPerformSkillOn(this);
        } else if(card.isLocationCard() && this.isTotem()) {
            if(ignoreTotemPlantingRequirements || playingType === PlayingTypes.ValidityCheck || playingType === PlayingTypes.Chatcommand) {
                return true;
            }
            return card.controller.equals(this.controller) &&
                this.game.getDudesAtLocation(card.gamelocation).find((dude: DudeCard) =>
                    dude.controller.equals(player) && dude.canPerformSkillOn(this) && !dude.booted
                );
        }
        return false;
    }

    isSpell() {
        return true;
    }
}

export = SpellCard;
