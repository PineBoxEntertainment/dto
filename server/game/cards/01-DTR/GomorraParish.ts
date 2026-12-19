import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class GomorraParish extends DeedCard {
    static code = '01057';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Gomorra Parish',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.ace(card => card.location === 'hand' && card.controller === this.controller)
            ],
            message: context => this.game.addMessage('{0} uses {1} and aces {2} from hand to gain 1 GR', context.player, this, context.costs.ace),
            handler: context => context.player.modifyGhostRock(1)
        });
    }
}
export = GomorraParish;
