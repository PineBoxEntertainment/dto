import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class NewTownHall extends DeedCard {
    static code = '24108';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Add a control point',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            message: context => this.game.addMessage('{0} uses {1} to add a permanent control point to itself', context.player, this),
            handler: () => {
                this.modifyControl(1, true);
            }
        });
        this.action({
            title: 'Noon: Remove all control points',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            message: context => this.game.addMessage('{0} uses {1} to remove all control points from itself', context.player, this),
            handler: () => {
                this.modifyControl(-this.control, true);
            }
        });
    }
}
export = NewTownHall;
