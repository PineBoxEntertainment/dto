import { requireDude, requireAbility } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
class BadCompany extends ActionCard {
    static code = '01117';
    setupCardAbilities() {
        this.action({
            title: 'Bad Company',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: { location: 'play area', controller: 'any', wanted: true },
                cardType: ['dude']
            },
            message: context => this.game.addMessage('{0} uses {1} to give {2} +3 bullets and make them a stud. ' +
                'If any player collects bounty on that dude this turn, they gain 4 extra GR', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.modifyBullets(3),
                        ability.effects.setAsStud()
                    ]
                }));
                this.game.onceConditional('onBountyCollected', { condition: event => event.card === chosenTarget }, event => {
                    if (!event.collector) {
                        throw new TypeError('Bounty collection requires its collector');
                    }
                    event.collector.modifyGhostRock(4);
                    this.game.addMessage('{0} collects 4 extra GR for bounty on {1} who was a really {2}', context.player, chosenTarget, this);
                });
            }
        });
    }
}
export = BadCompany;
