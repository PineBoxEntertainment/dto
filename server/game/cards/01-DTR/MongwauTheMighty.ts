import { requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class MongwauTheMighty extends DudeCard {
    static code = '01006';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Mongwau the Mighty',
            playType: ['shootout'],
            cost: ability.costs.discardFromPlay(card => this.equals(card.parent) &&
                card.hasKeyword('hex')),
            message: context => this.game.addMessage('{0} uses {1} and discards {2} to make him a stud', context.player, this, context.costs.discardFromPlay),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this,
                    effect: ability.effects.setAsStud()
                }));
            }
        });
    }
}
export = MongwauTheMighty;
