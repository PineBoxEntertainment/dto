import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class GageExportCo extends DeedCard {
    static code = '21043';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Gage Export Co.',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select a card',
                choosingPlayer: 'current',
                cardCondition: { location: 'discard pile', controller: 'current' }
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveGameAction(GameActions.shuffleIntoDeck({ cards: chosenTarget }), context).thenExecute(() => {
                    context.player.discardFromDrawDeck(1, discarded => this.game.addMessage('{0} uses {1} to shuffle {2} into draw deck and discard {3} from top of the draw deck', context.player, this, chosenTarget, discarded));
                });
            }
        });
    }
}
export = GageExportCo;
