import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');

class PearlysPalace extends DeedCard {
    static code = '01064';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'React: Pearly\'s Palace',
            when: {
                onPlayWindowOpened: event => event.playWindow.name === 'shootout plays'
            },
            cost: ability.costs.bootSelf(),
            message: context =>
                this.game.addMessage('{0} uses {1} to make a shootout play before any other player', context.player, this),
            handler: (context) => {
                if(context.event.name !== 'onPlayWindowOpened') {
                    return;
                }
                context.event.playWindow.makePlayOutOfOrder(context.player, this, { title: 'Make shootout play' });
            }
        });
    }
}

export = PearlysPalace;
