import { requireDude } from '../../types/cardScripts.js';
import type { CardScriptEvent } from '../../types/gameEvents.js';
import type AbilityDsl = require('../../abilitydsl.js');
import PhaseNames = require('../../Constants/PhaseNames.js');
import DeedCard = require('../../deedcard.js');
class GatewayStation extends DeedCard {
    static code = '21039';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction<CardScriptEvent<'onDrawHandDiscarded'>>({
            title: 'React: Gateway Station',
            triggerBefore: true,
            when: {
                onDrawHandDiscarded: event => event.player === this.controller && this.game.currentPhase === PhaseNames.Gambling
            },
            cost: [
                ability.costs.bootSelf(),
                ability.costs.payGhostRock<import('../../types/cardScripts.js').ScriptReactionContext<CardScriptEvent<'onDrawHandDiscarded'>>>(1),
                ability.costs.discardFromHand()
            ],
            target: {
                activePromptTitle: 'Choose a card to take',
                choosingPlayer: 'current',
                cardCondition: { location: 'draw hand', controller: 'current' },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} and discards {2} to put {3} into their play hand ', context.player, this, context.costs.discardFromHand, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                context.player.moveCardWithContext(chosenTarget, 'hand', context);
            }
        });
    }
}
export = GatewayStation;
