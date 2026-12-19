import type { DeckInspectionProperties } from '../types/searchActions.js';

import GameAction = require('./GameAction.js');

class LookAtDeck extends GameAction<DeckInspectionProperties> {
    constructor() {
        super('lookAtHand');
    }

    canChangeGameState({ lookingAt, amount = 1 }: DeckInspectionProperties) {
        return lookingAt.drawDeck.length > 0 && amount > 0;
    }

    createEvent({ player, lookingAt, context, amount = 1, additionalButtons = [], onMenuCommand = () => true }: DeckInspectionProperties) {
        const actualAmount = Math.min(amount, lookingAt.drawDeck.length);
        return this.event('onLookAtDeck', { player, lookingAt, amount: actualAmount }, event => {
            const topCards = event.topCards = event.lookingAt.drawDeck.slice(0, event.amount);
            context.game.promptForSelect(event.player, {
                activePromptTitle: `Look at ${event.lookingAt.name}'s deck`,
                source: context.source,
                revealTargets: true,
                cardCondition: card => card.location === 'draw deck' && card.controller.equals(event.lookingAt) && topCards.includes(card),
                additionalButtons,
                onSelect: () => false,
                onMenuCommand
            });
        });
    }
}

export = new LookAtDeck();
