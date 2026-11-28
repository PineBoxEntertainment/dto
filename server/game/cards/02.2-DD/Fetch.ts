import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class Fetch extends SpellCard {
    static code = '03018';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Fetch',
            playType: 'cheatin resolution',
            cost: ability.costs.bootSelf(),
            difficulty: 5,
            onSuccess: (context) => {
                if (this.game.shootout) {
                    this.game.resolveGameAction(GameActions.decreaseCasualties({
                        player: context.player,
                        amount: 3
                    }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to suffer 3 less casualties', context.player, this);
                    });
                }
                this.game.before('onDrawHandDiscarded', event => {
                    this.game.promptForSelect(event.player, {
                        activePromptTitle: 'Select a card',
                        waitingPromptTitle: 'Waiting for opponent to select card',
                        cardCondition: card => card.location === 'draw hand' && card.controller === this.controller,
                        cardType: ['dude', 'deed', 'goods', 'spell', 'action', 'joker'],
                        onSelect: (player, card) => {
                            const selectedCard = requireCard(card);
                            if (player.moveCardWithContext(selectedCard, 'hand', context)) {
                                this.game.addMessage('{0} places {1} back to their hand thanks to {2}', player, selectedCard, this);
                            }
                            else {
                                this.game.addMessage('{0} cannot place {1} to their hand because some effect prevents them from doing so', player, selectedCard);
                            }
                            return true;
                        },
                        source: this
                    });
                }, true, event => event.player === context.player);
            },
        });
    }
}
export = Fetch;
