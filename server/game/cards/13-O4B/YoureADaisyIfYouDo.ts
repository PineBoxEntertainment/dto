import { requireCard, requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class YoureADaisyIfYouDo extends ActionCard {
    static code = '21054';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'You\'re A Daisy If You Do',
            playType: 'noon',
            cost: ability.costs.boot({
                type: 'dude',
                controller: 'current',
                condition: card => card.isStud() && card.isInTownSquare()
            }),
            target: {
                activePromptTitle: 'Choose an opposing dude',
                cardCondition: { location: 'play area', controller: 'opponent' },
                cardType: ['dude'],
                gameAction: 'moveDude'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.moveDude({ card: chosenTarget, targetUuid: this.game.townsquare.uuid }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to move {2} to Town Square', context.player, this, chosenTarget);
                });
                if (chosenTarget.control > requireDude(context.costs.boot).control) {
                    this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to boot {2}', context.player, this, chosenTarget);
                    }));
                }
                else {
                    this.game.resolveGameAction(GameActions.unbootCard({ card: chosenTarget }).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to unboot {2}', context.player, this, chosenTarget);
                    }));
                }
                this.game.queueSimpleStep(() => {
                    if (requireDude(context.costs.boot).gamelocation === chosenTarget.gamelocation) {
                        this.game.resolveGameAction(GameActions.callOut({ caller: requireDude(context.costs.boot), callee: chosenTarget }), context);
                    }
                    else {
                        this.game.addMessage('{0} uses {1} but cannot call out {2} with {3} because they are not in the same location', context.player, this, chosenTarget, requireDude(context.costs.boot));
                    }
                });
            }
        });
    }
}
export = YoureADaisyIfYouDo;
