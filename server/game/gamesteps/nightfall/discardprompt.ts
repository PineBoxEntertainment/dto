import {requireAutomaton, requireCardArray} from '../../types/roundPrompts.js';
import type {RoundPromptCard, RoundPromptPlayer, RoundPromptGame} from '../../types/roundPrompts.js';
import PlayerOrderPrompt = require('../playerorderprompt.js');

class DiscardPrompt<Card extends RoundPromptCard = RoundPromptCard, Player extends RoundPromptPlayer<Card> = RoundPromptPlayer<Card>,
    Game extends RoundPromptGame<Card, Player> = RoundPromptGame<Card, Player>> extends PlayerOrderPrompt<Card, Player, Game> {
    continue() {
        if(!this.isComplete()) {
            if(this.requireCurrentPlayer().discardAllDuringNightfall()) {
                if(this.requireCurrentPlayer().hand.length) {
                    this.game.addMessage('{0} discards {1} as part of Nightfall', this.currentPlayer, this.requireCurrentPlayer().hand);
                    this.requireCurrentPlayer().discardCards(this.requireCurrentPlayer().hand);
                } else {
                    const player = this.requireCurrentPlayer();
                    this.game.queueSimpleStep(() => this.game.addMessage('{0} does not discard any card as part of Nightfall', player));
                }
                this.completePlayer();
            } else {
                if(this.game.isSolo() && this.requireCurrentPlayer().equals(this.game.automaton)) {
                    this.handleSolo();
                } else {
                    const discardNum = this.requireCurrentPlayer().getNumberOfDiscardsAtNightfall();
                    if(discardNum > 0) {
                        this.game.promptForSelect(this.requireCurrentPlayer(), {
                            activePromptTitle: `Select up to ${discardNum} cards from hand to discard`,
                            cardCondition: card => card.location === 'hand' &&
                            card.controller.equals(this.currentPlayer),
                            multiSelect: true,
                            numCards: discardNum,
                            onSelect: (player, cards) => {
                                this.discardCards(player, requireCardArray(cards));
                                return true;
                            },
                            onCancel: player => this.noDiscard(player)
                        });
                    } else {
                        this.noDiscard(this.requireCurrentPlayer());
                    }
                }
            }
        }

        return this.isComplete();
    }

    handleSolo() {
        const cardsToDiscard = requireAutomaton<Card, Player>(this.game).getCardsToDiscardOnNightfall();
        this.discardCards(requireAutomaton<Card, Player>(this.game), cardsToDiscard);
    }

    private requireCurrentPlayer(): Player {
        const player = this.currentPlayer;
        if(!player) {
            throw new TypeError('Nightfall prompt requires a current player');
        }
        return player;
    }

    discardCards(player: Player, cards: Card[]) {
        player.discardCards(cards);
        this.game.addMessage('{0} discards {1} as part of Nightfall', player, cards);
        this.completePlayer();
    }

    noDiscard(player: Player) {
        this.game.queueSimpleStep(() => this.game.addMessage('{0} does not discard any card as part of Nightfall', player));
        this.completePlayer();
    }
}

export = DiscardPrompt;
