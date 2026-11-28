import { requireDude } from '../../types/cardScripts.js';
import type { CardScriptEvent } from '../../types/gameEvents.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class GetOffMyLand extends ActionCard {
    static code = '23047';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction<CardScriptEvent<'onDudeMoved'>>({
            title: 'React: Get Off My Land!',
            when: {
                onDudeMoved: event => event.card.controller !== this.owner &&
                    this.owner.findLocation(event.target)
            },
            cost: ability.costs.payGhostRock<import('../../types/cardScripts.js').ScriptReactionContext<CardScriptEvent<'onDudeMoved'>>>(context => Number(context.event.card.influence)),
            target: {
                activePromptTitle: 'Choose dude to move',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: (card, context) => card.isAdjacent(context.event.target)
                },
                cardType: ['dude'],
                gameAction: 'moveDude'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.moveDude({
                    card: chosenTarget,
                    targetUuid: context.event.target
                }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to move {2} to {3} to fend off an intruder', context.player, this, chosenTarget, chosenTarget.locationCard);
                });
            }
        });
    }
}
export = GetOffMyLand;
