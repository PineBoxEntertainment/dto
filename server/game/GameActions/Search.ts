import type {VisibilityCard} from '../types/visibility.js';
import type { SearchProperties, SearchContext, SearchPlayer, SearchCard } from '../types/searchActions.js';
import type { ActionProperties, CardLocation } from '../types/gameActions.js';
import type { AbilityMessageOutput } from '../types/abilities.js';
import GameAction = require('./GameAction.js');
import AbilityMessage = require('../AbilityMessage.js');
import CardMatcher = require('../CardMatcher.js');
import Shuffle = require('./Shuffle.js');

class Search<Context extends SearchContext = SearchContext> extends GameAction<ActionProperties & {context: Context}> {
    gameAction: SearchProperties<Context>['gameAction'];
    match: NonNullable<SearchProperties<Context>['match']>;
    topCards: number | undefined;
    numToSelect: number | undefined;
    mode: SearchProperties<Context>['mode'];
    doNotShuffleDeck: boolean | undefined;
    playerFunc: (context: Context) => SearchPlayer;
    searchedPlayerFunc: (context: Context) => SearchPlayer;
    title: string | undefined;
    location: CardLocation | CardLocation[];
    handler: SearchProperties<Context>['handler'];
    message: AbilityMessageOutput<Context>;
    cancelMessage: SearchProperties<Context>['cancelMessage'];
    constructor({ gameAction, location, match, message, cancelMessage, topCards, numToSelect, mode,
        doNotShuffleDeck, player, searchedPlayer, title, handler }: SearchProperties<Context>) {
        super('search');
        this.gameAction = gameAction;
        this.match = match || {};
        this.topCards = topCards;
        this.numToSelect = numToSelect;
        this.mode = mode;
        this.doNotShuffleDeck = doNotShuffleDeck;
        if(player) {
            this.playerFunc = (() => player);
        } else {
            this.playerFunc = (context => context.player);
        }
        this.searchedPlayerFunc = searchedPlayer || this.playerFunc;
        this.title = title;
        this.location = location || ['draw deck'];
        this.handler = handler;
        if(this.handler && this.gameAction) {
            throw new Error('Search cannot have both `gameAction` and `handler` property.');
        }
        this.message = AbilityMessage.create<Context>(message);
        this.cancelMessage = cancelMessage;
    }

    canChangeGameState({ context }: ActionProperties & {context: Context}) {
        const player = this.searchedPlayerFunc(context);
        return player.drawDeck.length > 0 || (this.topCards ?? 0) > 0;
    }

    createEvent({ context }: ActionProperties & {context: Context}) {
        const player = this.playerFunc(context);
        const searchedPlayer = this.searchedPlayerFunc(context);
        return this.event('onDeckSearched', { player, searchedPlayer }, event => {
            const revealFunc = this.createRevealDrawDeckCards({ choosingPlayer: event.player, searchedPlayer: event.searchedPlayer, numCards: this.topCards });
            const searchCondition = this.createSearchCondition(event.searchedPlayer);
            const modeProps: {mode?: SearchProperties<Context>['mode']; numCards?: number} = this.numToSelect ? {mode: this.mode || 'upTo', numCards: this.numToSelect} : {};
            if(this.location.includes('draw deck')) {
                context.game.cardVisibility.addRule(revealFunc);
            }
            context.game.promptForSelect(event.player, Object.assign(modeProps, {
                activePromptTitle: this.title,
                context: context,
                cardCondition: searchCondition,
                onSelect: (_player: SearchPlayer, result: SearchCard | SearchCard[] | undefined) => {
                    context.searchTarget = result;
                    this.message.output(context.game, context);
                    if(this.gameAction) {
                        event.thenAttachEvent(this.gameAction.createEvent(context));
                    }
                    if(this.handler) {
                        let searchTargets = context.searchTarget;
                        if(this.numToSelect === 1 && !context.searchTarget) {
                            throw new TypeError('Single-card search requires a selected target');
                        }
                        if(this.numToSelect === 1 && Array.isArray(context.searchTarget) && context.searchTarget.length) {
                            searchTargets = context.searchTarget[0];
                        }
                        const thenEvent = this.event('onActionOnSearchedCard', { cards: searchTargets, context: context },
                            event => {
                                if(!this.handler) {
                                    throw new TypeError('Search handler is missing');
                                }
                                return this.handler(event.cards, event.context);
                            });
                        event.thenAttachEvent(thenEvent);
                    }
                    return true;
                },
                onCancel: () => {
                    const pilesMessage = context.game.getArrayAsText(Array.isArray(this.location) ? this.location : [this.location]);
                    const formattedCancelMessage = AbilityMessage.create<Context>(this.cancelMessage || '{player} uses {source} to search their ' + pilesMessage + ' but does not find a card');
                    formattedCancelMessage.output(context.game, context);
                    return true;
                },
                source: context.source
            }));
            if(this.location.includes('draw deck')) {
                context.game.queueSimpleStep(() => {
                    context.game.cardVisibility.removeRule(revealFunc);
                    if(!this.doNotShuffleDeck) {
                        event.thenAttachEvent(Shuffle.createEvent({ player: event.searchedPlayer }));
                        context.game.addMessage('{0} shuffles their deck', event.searchedPlayer);
                    }
                });
            }
        });
    }

    createRevealDrawDeckCards({ choosingPlayer, searchedPlayer, numCards }: {choosingPlayer: SearchPlayer; searchedPlayer: SearchPlayer; numCards?: number}) {
        if(!this.location.includes('draw deck')) {
            return () => true;
        }
        const validLocations = this.location;
        if(numCards && choosingPlayer.drawDeck.length < numCards) {
            choosingPlayer.shuffleDiscardToDrawDeck(true);
        }
        return function(card: VisibilityCard, player: unknown) {
            if(player !== choosingPlayer) {
                return false;
            }

            if(numCards) {
                const cards = choosingPlayer.searchDrawDeck(numCards);
                return cards.some(candidate => candidate === card);
            }

            return card.location !== undefined && (typeof validLocations === 'string' ? validLocations.includes(card.location) : validLocations.some(location => location === card.location)) && card.controller.equals(searchedPlayer);
        };
    }

    createSearchCondition(player: SearchPlayer) {
        const match = Object.assign({ location: this.location, controller: player }, this.match);
        const baseMatcher = CardMatcher.createMatcher<SearchCard, Context>(match);
        const topCards = this.topCards ? player.searchDrawDeck(this.topCards) : [];

        return (card: SearchCard, context: Context) => {
            if(!baseMatcher(card, context)) {
                return false;
            }

            if(this.topCards && !topCards.includes(card)) {
                return false;
            }

            if(!this.gameAction) {
                return true;
            }

            const result = this.numToSelect ? [card] : card;

            context.searchTarget = result;
            const isActionAllowed = this.gameAction.allow(context);
            context.searchTarget = null;
            return !!isActionAllowed;
        };
    }
}

export = Search;
