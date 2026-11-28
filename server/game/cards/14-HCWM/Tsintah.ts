import { requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class Tsintah extends DudeCard {
    static code = '22017';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Tsintah',
            playType: ['shootout'],
            cost: ability.costs.boot(card => card.parent && ((card.parent === this && card.hasKeyword('spirit')) ||
                (card.parent.gamelocation === this.gamelocation && card.hasKeyword('totem')))),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this,
                    effect: ability.effects.setAsStud()
                }));
                const thisLocationCard = this.locationCard;
                if(!thisLocationCard) {
                    return;
                }
                const isAdjacentToHolyGround = thisLocationCard.getType() === 'deed' && this.game.findLocations(card => card.hasKeyword('holy ground') && card.isAdjacent(this.gamelocation)).length > 0;
                if(thisLocationCard.hasKeyword('holy ground') || isAdjacentToHolyGround) {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: this,
                        effect: ability.effects.modifyBullets(1)
                    }));
                    this.game.addMessage('{0} uses {1} to give her +1 bullets and make her a stud', context.player, this);
                } else {
                    this.game.addMessage('{0} uses {1} to make her a stud', context.player, this);
                }
            }
        });
    }
}
export = Tsintah;
