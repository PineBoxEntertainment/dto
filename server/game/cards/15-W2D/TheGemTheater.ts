import { requireAbility, requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class TheGemTheater extends DeedCard {
    static code = '23032';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: The Gem Theatre',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            ifCondition: () => this.game.shootout && this.game.shootout.shootoutLocation.uuid === this.uuid,
            ifFailMessage: context => this.game.addMessage('{0} uses {1}, but it does not have any effect because shootout is not taking place there', context.player, this),
            message: context => this.game.addMessage('{0} uses {1} to make all dudes in a shootout draws', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireShootout(this.game).getParticipants(),
                    effect: ability.effects.setAsDraw()
                }));
            }
        });
    }
}
export = TheGemTheater;
