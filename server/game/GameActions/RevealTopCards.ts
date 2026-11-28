import type {VisibilityCard} from '../types/visibility.js';
import type { RevealActionProperties, RevealProperties } from '../types/searchActions.js';

import GameAction = require('./GameAction.js');

class RevealTopCards extends GameAction<RevealActionProperties> {
    constructor() {
        super('revealTopCards');
    }

    canChangeGameState({ player, amount, context }: RevealActionProperties) {
        return (amount ?? 0) > 0 && context.game.getPlayers().includes(player);
    }

    createEvent({ player, context, amount = 1, properties }: RevealActionProperties) {
        const normalized = this.defaultProperties(properties);
        const actualAmount = Math.min(amount, player.drawDeck.length);
        if(actualAmount < amount) {
            const savedCards = [...player.drawDeck];
            player.drawDeck = [];
            player.shuffleDiscardToDrawDeck();
            player.drawDeck = savedCards.concat(player.drawDeck);
        }
        const topCards = player.drawDeck.slice(0, amount);
        const revealFunc = (card: VisibilityCard) => topCards.some(candidate => candidate === card);
        const revealEvent = this.event('onCardsRevealed', { player, topCards, context }, event => {
            event.context.game.addMessage('{0} uses {1} to reveal top 5 cards of their deck: {2}', 
                event.player, event.context.source, event.topCards);
            const possibleCards = event.topCards.filter(card => normalized.selectCondition(card));
            if(possibleCards.length > 0) {
                event.context.game.cardVisibility.addRule(revealFunc);            
                context.game.promptForSelect(event.player, {
                    activePromptTitle: normalized.activePromptTitle,
                    source: context.source,
                    revealTargets: true,
                    cardCondition: card => possibleCards.includes(card),
                    numCards: normalized.numCards,
                    multiSelect: true,
                    additionalButtons: normalized.additionalButtons,
                    onSelect: (player, cards) => {
                        event.selectedCards = cards;
                        if(normalized.onSelect) {
                            normalized.onSelect(player, cards);
                            return true;
                        }
                        return false;
                    },
                    onMenuCommand: normalized.onMenuCommand
                });
            }
        });
        revealEvent.thenExecute(event => {
            event.context.game.cardVisibility.removeRule(revealFunc);
        });
        return revealEvent;
    }

    defaultProperties(properties: RevealProperties | undefined) {
        let defaultProperties = {
            activePromptTitle: 'Revealed cards',
            additionalButtons: [],
            selectCondition: () => true,
            onMenuCommand: () => true
        };
        return Object.assign(defaultProperties, properties);
    }
}

export = new RevealTopCards();
