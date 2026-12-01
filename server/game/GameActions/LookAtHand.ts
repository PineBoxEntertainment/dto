import type {VisibilityCard} from '../types/visibility.js';
import type { HandInspectionProperties, SearchCard } from '../types/searchActions.js';

import MathHelper = require('../MathHelper.js');
import GameAction = require('./GameAction.js');

class LookAtHand extends GameAction<HandInspectionProperties> {
    constructor() {
        super('lookAtHand');
    }

    canChangeGameState({ opponent }: HandInspectionProperties) {
        return opponent && opponent.hand.length > 0;
    }

    createEvent({ player, opponent, title, numToShow, numToSelect, condition, onSelect, onCancel, context }: HandInspectionProperties) {
        const params = {
            title: title || `Look at ${opponent.name}'s hand`,
            numToShow: numToShow || opponent.hand.length,
            numToSelect: numToSelect || 1,
            condition: condition || (() => true),
            onSelect: onSelect || (() => true),
            onCancel: onCancel || (() => true)
        };
        if(params.numToShow > opponent.hand.length) {
            params.numToShow = opponent.hand.length;
        }
        let workHand = opponent.hand;
        const cardsToLook: SearchCard[] = [];
        while(cardsToLook.length < params.numToShow && workHand.length > 0) {
            const selectedCard = workHand[MathHelper.randomInt(workHand.length)];
            workHand = workHand.filter(card => card !== selectedCard);
            cardsToLook.push(selectedCard);
        }
        return this.event('onLookAtHand', { player, opponent }, event => {
            const revealFunc = (card: VisibilityCard) => cardsToLook.some(candidate => candidate === card);
            context.game.cardVisibility.addRule(revealFunc);
            context.game.promptForSelect(event.player, {
                activePromptTitle: params.title,
                source: context.source,
                multiSelect: true,
                numCards: params.numToSelect,
                cardCondition: card => card.location === 'hand' &&
                    card.controller.equals(event.opponent) &&
                    context.game.isCardVisible(card, event.player) &&
                    params.condition(card),
                onSelect: (player, cards) => {
                    params.onSelect(player, cards);
                    return true;
                },
                onCancel: player => params.onCancel(player)
            });
            context.game.queueSimpleStep(() => {
                context.game.cardVisibility.removeRule(revealFunc);
            });
        });
    }
}

export = new LookAtHand();
