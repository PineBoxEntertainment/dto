import type { CardScriptEvent } from '../../types/gameEvents.js';
import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class TheWhateleyEstate extends DeedCard {
    static code = '05023';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.traitReaction<CardScriptEvent<'onDudeEnteredLocation'>>({
            when: {
                onDudeEnteredLocation: event => this.equals(event.gameLocation.locationCard) &&
                    !this.owner.equals(event.card.controller)
            },
            handler: context => {
                this.game.resolveGameAction(GameActions.bootCard({ card: context.event.card }), context);
            }
        });
        this.action({
            title: 'The Whateley Estate',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a card',
                cardCondition: { location: 'dead pile', controller: 'current' },
                cardType: ['deed', 'goods', 'spell', 'action', 'joker']
            },
            message: context => this.game.addMessage('{0} uses {1} to move {2} from Boot Hill to discard pile', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireCard(context.target);
                if (!context.player.moveCardWithContext(chosenTarget, 'discard pile', context)) {
                    this.game.addMessage('{0} cannot move {1} because some effect prevents them from doing so', context.player, chosenTarget);
                }
            }
        });
    }
}
export = TheWhateleyEstate;
