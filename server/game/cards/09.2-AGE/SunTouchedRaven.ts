import { requireDude, requireCards } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class SunTouchedRaven extends SpellCard {
    static code = '16016';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Sun-Touched Raven',
            playType: 'shootout',
            cost: ability.costs.bootSelf(),
            difficulty: 6,
            onSuccess: (context) => {
                this.game.resolveGameAction(GameActions.search({
                    title: 'Select up to 3 cards to discard',
                    topCards: 5,
                    location: ['draw deck'],
                    numToSelect: 3,
                    doNotShuffleDeck: true,
                    message: {
                        format: '{player} plays {source} and looks at top 5 cards of their deck to discard {searchTarget}'
                    },
                    cancelMessage: {
                        format: '{player} plays {source} and looks at top 5 cards of their deck, but does not discard any of them'
                    },
                    handler: (cards, searchContext) => {
                        context.player.discardCards(requireCards(cards), () => true, {}, searchContext);
                    }
                }), context).thenExecute(() => {
                    this.game.promptForYesNo(context.player, {
                        title: `Do you want to boot ${requireDude(this.parent).title} to draw a card?`,
                        onYes: () => {
                            this.game.resolveGameAction(GameActions.bootCard({ card: requireDude(this.parent) }), context).thenExecute(() => {
                                this.game.resolveGameAction(GameActions.drawCards({ player: context.player, amount: 1 }), context).thenExecute(() => {
                                    this.game.addMessage('{0} uses {1} to boot {2} and draw a card', context.player, this, this.parent);
                                });
                            });
                        },
                        source: this
                    });
                });
            },
        });
    }
}
export = SunTouchedRaven;
