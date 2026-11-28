import {requireAutomaton, requireCardArray} from '../../types/roundPrompts.js';
import type {RoundPromptCard, RoundPromptPlayer, RoundPromptGame} from '../../types/roundPrompts.js';
import BaseStep = require('../basestep.js');

class DiscardToHandSizePrompt<Card extends RoundPromptCard = RoundPromptCard, Player extends RoundPromptPlayer<Card> = RoundPromptPlayer<Card>,
    Game extends RoundPromptGame<Card, Player> = RoundPromptGame<Card, Player>> extends BaseStep<Game, Player, Card> {
    players: Player[];
    constructor(game: Game) {
        super(game);
        this.players = this.game.getPlayersInFirstPlayerOrder();
    }

    continue() {
        while(this.players.length) {
            const currentPlayer = this.players.shift();
            if(!currentPlayer) {
                throw new TypeError('Discard queue lost its current player');
            }
            if(currentPlayer.isOverHandsizeLimit()) {
                if(this.game.isSolo() && currentPlayer === requireAutomaton<Card, Player>(this.game)) {
                    this.handleSolo();
                } else {
                    this.promptPlayerToDiscard(currentPlayer);
                }
                return false;
            }
        }
        this.game.raiseEvent('onHandsizeLimitChecked');
    }

    promptPlayerToDiscard(currentPlayer: Player) {
        const overHandsize = currentPlayer.hand.length - currentPlayer.handSize;
        const cardOrCards = overHandsize === 1 ? 'card' : 'cards';
        this.game.promptForSelect(currentPlayer, {
            mode: 'exactly',
            numCards: overHandsize,
            activePromptTitle: `Select ${overHandsize} ${cardOrCards} to discard down to hand size`,
            waitingPromptTitle: 'Waiting for opponent to discard down to hand size',
            cardCondition: card => card.location === 'hand' && card.controller.equals(currentPlayer),
            onSelect: (player, cards) => this.discardCards(player, requireCardArray(cards)),
            onCancel: (player) => this.cancelSelection(player)
        });
    }

    discardCards(player: Player, cards: Card[]) {
        // Reverse the order selection so that the first card selected ends up
        // on the top of the discard pile.
        cards = cards.reverse();
        player.discardCards(cards, () => {
            this.game.addMessage('{0} discards {1} to meet hand size limit', player, cards);
        });
        return true;
    }

    cancelSelection(player: Player) {
        this.game.addAlert('danger', '{0} continues without discarding down to hand size', player, this);
        return true;
    }

    handleSolo() {
        const cardsToDiscard = requireAutomaton<Card, Player>(this.game).getCardsToDiscardDownToHandSize();
        if(cardsToDiscard.length) {
            this.discardCards(requireAutomaton<Card, Player>(this.game), cardsToDiscard);
        }
    }
}

export = DiscardToHandSizePrompt;
