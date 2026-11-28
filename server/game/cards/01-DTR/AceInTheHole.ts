import { requireCard } from '../../types/cardScripts.js';
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class AceInTheHole extends SpellCard {
    static code = '01101';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellReaction({
            when: {
                onDrawHandsRevealed: event => event.shootout
            },
            cost: [
                ability.costs.bootSelf(),
                ability.costs.bootParent()
            ],
            difficulty: 6,
            onSuccess: context => {
                const attachedDude = requireDude(this.parent);
                if (context.player.hand.length <= 0) {
                    this.game.addMessage('{0} uses {1} but it does not have any effect because they have empty hand', context.player, this, attachedDude);
                    return;
                }
                this.game.promptForSelect(context.player, {
                    activePromptTitle: 'Select a card to ace',
                    waitingPromptTitle: 'Waiting for opponent to select card',
                    cardCondition: card => card.controller === context.player && card.location === 'draw hand',
                    onSelect: (player, cardToAce) => {
                        const selectedCardToAce = requireCard(cardToAce);
                        if (player.hand.length > 0) {
                            this.game.resolveGameAction(GameActions.aceCard({ card: selectedCardToAce }));
                            this.game.promptForSelect(player, {
                                activePromptTitle: 'Select a card to put into draw hand',
                                waitingPromptTitle: 'Waiting for opponent to select replacement card',
                                cardCondition: card => card.controller === context.player && card.location === 'hand',
                                onSelect: (player, replacementCard) => {
                                    const replacement = requireCard(replacementCard);
                                    if (player.moveCardWithContext(replacement, 'draw hand', context)) {
                                        this.game.addMessage('{0} uses {1} cast by {2} to ace {3} in draw hand and replace it with {4}', context.player, this, attachedDude, selectedCardToAce, replacementCard);
                                        player.determineHandResult('changes hand to');
                                    }
                                    else {
                                        this.game.addMessage('{0} uses {1} cast by {2}, but some effect prevents them from moving {3} to draw hand', context.player, this, attachedDude, replacementCard);
                                    }
                                    return true;
                                }
                            });
                        }
                        return true;
                    }
                });
            }
        });
    }
}
export = AceInTheHole;
