import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class KivaOfFathomlessReach extends DeedCard {
    static code = '22033';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'React: Kiva of Fathomless Reach',
            when: {
                onSundownAfterVictoryCheck: () => true
            },
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose your dude to move',
                cardCondition: { location: 'play area', controller: 'current' },
                cardType: ['dude'],
                gameAction: 'moveDude'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to move {2} to Town Square', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.moveDude({
                    card: chosenTarget, targetUuid: this.game.townsquare.uuid
                }), context);
            }
        });
    }
}
export = KivaOfFathomlessReach;
