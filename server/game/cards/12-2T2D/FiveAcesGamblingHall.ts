import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class FiveAcesGamblingHall extends DeedCard {
    static code = '20035';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'React: Five Aces Gambling Hall',
            when: {
                onPossesFormed: () => this.game.shootout && this.game.shootout.mark.owner === this.controller
            },
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose dude to join',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    participating: false,
                    wanted: true
                },
                cardType: ['dude'],
                gameAction: 'joinPosse'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to join {2} to posse', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.joinPosse({ card: chosenTarget }), context);
            }
        });
    }
}
export = FiveAcesGamblingHall;
