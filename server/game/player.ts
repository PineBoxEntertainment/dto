import type DrawCard = require('./drawcard.js');
import DrawCardClass = require('./drawcard.js');
import type DudeCard = require('./dudecard.js');
import type TownsquareCard = require('./townsquarecard.js');
import type { AttachmentHost } from './types/physicalCards.js';
import type OutfitCard = require('./outfitcard.js');
import {isDudeCard, isDeedCard} from './types/physicalCards.js';
import type {EngineDeckData, NumericStat} from './types/physicalCards.js';
import type {EngineUser, EngineFrame, AdditionalPile, CorePutIntoPlayOptions, MoveCardOptions, CardCallback, PullProperties, PullContext, StoredPullProperties} from './types/core.js';
import type {PlayingType} from './types/reducers.js';
import type {CardLocation, ActionOptions} from './types/gameActions.js';
import type {MovementOptions} from './types/movementActions.js';
import type {EventNode} from './types/events.js';
import type {CardCondition} from './types/selectors.js';
import type {PromptData} from './types/prompts.js';
import type {GhostRockSpend} from './types/ghostRock.js';
import type {ManagedReducer, EmptyOpponent} from './types/core.js';
import DudeClass = require('./dudecard.js');
type CardTarget = DrawCard | TownsquareCard;
type Viewer = Player | Spectator<EngineUser> | import('./anonymousspectator.js');
import type Game = require('./game.js');
import shuffle = require('lodash.shuffle');
import LocationCardClass = require('./locationcard.js');
import TechniqueCardClass = require('./techniquecard.js');
import type {PromptSource} from './types/prompts.js';
type PlayAction = ReturnType<DrawCard['getPlayActions']>[number];
type PlayContext = import('./types/standardPlay.js').StandardPlayContext;
interface DiscardOptions extends ActionOptions {discardExactly?: boolean; required?: boolean; title?: string; activePromptTitle?: string; waitingPromptTitle?: string; source?: PromptSource; condition?: (card: DrawCard) => unknown}
type InventHandler = (context: PullContext, scientist: DudeCard) => unknown;

import Spectator = require('./spectator.js');
import CardMatcher = require('./CardMatcher');
import Deck = require('./Deck');
import HandResult = require('./handresult.js');
import Location = require('./gamelocation.js');
import AtomicEvent = require('./AtomicEvent');
import SimultaneousEvents = require('./SimultaneousEvents.js');
import Event = require('./event');
import AbilityContext = require('./AbilityContext.js');
import AttachmentPrompt = require('./gamesteps/attachmentprompt.js');
import DeedStreetSidePrompt = require('./gamesteps/deedstreetsideprompt.js');
import PlayableLocation = require('./playablelocation.js');
import PlayActionPrompt = require('./gamesteps/playactionprompt.js');
import PlayerPromptState = require('./playerpromptstate.js');
import GameActions = require('./GameActions');
import RemoveFromGame = require('./GameActions/RemoveFromGame');
import GhostRockSource = require('./GhostRockSource.js');

import Constants = require('./Constants/index.js');
const {UUID, TownSquareUUID, StartingHandSize, StartingDiscardNumber, HereticJokerCodes} = Constants;
import JokerPrompt = require('./gamesteps/jokerprompt.js');
import ReferenceConditionalSetProperty = require('./PropertyTypes/ReferenceConditionalSetProperty.js');
import PhaseNames = require('./Constants/PhaseNames.js');
import MathHelper = require('./MathHelper.js');
import PlayingTypes = require('./Constants/PlayingTypes.js');

/** @typedef {import('./game')} Game */

class Player extends Spectator<EngineUser> {
    declare game: Game;
    declare phase: '' | import('./types/phases.js').PhaseIdentifier | undefined;
    declare unscriptedCardPlayed: import('./drawcard.js') | null | undefined;
    declare unscriptedPull: { pullingDude?: import('./drawcard.js') | null; isSuccessful?: boolean | null; } | null | undefined;
    declare socket: import('../socket.js') | undefined;
    declare playableLocations: PlayableLocation<import('./drawcard.js'), boolean>[] | undefined;
    declare flags: import('./PropertyTypes/ReferenceCountedSetProperty.js') | undefined;
    declare locations: Location.GameLocation<DudeCard, Game, import('./locationcard.js')>[];
    declare beingPlayed: DrawCard[];
    declare drawDeck: DrawCard[];
    declare hand: DrawCard[];
    declare drawHand: DrawCard[];
    declare cardsInPlay: DrawCard[];
    declare deadPile: DrawCard[];
    declare discardPile: DrawCard[];
    declare additionalPiles: Record<string, AdditionalPile>;
    declare triggerRestrictions: ((ability: object) => unknown)[];
    declare playCardRestrictions: ((card: DrawCard, playingType: PlayingType) => unknown)[];
    declare owner: boolean;
    declare rankModifier: number;
    declare persistentRankModifier: number;
    declare currentCasualties: number;
    declare deck: EngineDeckData & {name?: string; selected?: boolean; standaloneDeckId?: string | number};
    declare handSize: number;
    declare discardNumber: number;
    declare costReducers: ManagedReducer[];
    declare redrawBonus: number;
    declare control: number;
    declare stash: number;
    declare maxInfByLocation: number;
    declare ghostrockSources: GhostRockSource<Partial<import('./types/ghostRock.js').GhostRockSpend<unknown, unknown>>>[];
    declare timerSettings: import('../types/user.js').TimerSettings;
    declare shuffleArray: <T>(cards: T[]) => T[];
    declare availableGrifterActions: number;
    declare currentCheck: boolean;
    declare promptState: PlayerPromptState<CardTarget>;
    declare options: ReferenceConditionalSetProperty<unknown, boolean | null | undefined>;
    declare maxAllowedCheatin: number;
    declare numCheatinPlayed: number;
    declare drawHandRevealed: boolean | undefined;
    declare drawHandSelected: boolean | undefined;
    declare handResult: HandResult | undefined;
    declare pass: boolean | undefined;
    declare legend: import('./legendcard.js') | undefined;
    declare outfit: import('./outfitcard.js') | undefined;
    declare allCards: DrawCard[] | undefined;
    declare startingPosse: number | undefined;
    declare preparedDeck: ReturnType<Deck['prepare']> | undefined;
    declare firstPlayer?: boolean | null;
    declare standaloneDeckId?: string | number;
    declare cannotGainGhostRock?: boolean;
    declare lost?: boolean;
    declare cardsInPlayBeforeSetup?: DrawCard[];
    declare showDeck: boolean | undefined;
    declare posse: boolean | undefined;
    declare readyToStart: boolean | undefined;
    declare upkeepPaid: boolean | undefined;
    declare debtor?: boolean;
    declare passTurn: boolean | undefined;
    declare noTimer: boolean | undefined;
    declare resetTimerAtEndOfRound: boolean | undefined;

    constructor(id: string | number, user: EngineUser, owner: boolean, game: Game) {
        super(id, user);

        // Ensure game is set before any cards have been created.
        /** @type {Game} */
        this.game = game;

        //DTR specific
        this.locations = [];

        this.beingPlayed = [];
        this.drawDeck = [];
        this.hand = [];
        this.drawHand = [];
        this.cardsInPlay = [];
        this.deadPile = [];
        this.discardPile = [];
        this.additionalPiles = {};
        this.triggerRestrictions = [];
        this.playCardRestrictions = [];

        this.owner = owner;
        this.rankModifier = 0;
        this.persistentRankModifier = 0;
        this.currentCasualties = 0;
        this.deck = {};
        this.handSize = StartingHandSize;
        this.discardNumber = StartingDiscardNumber;
        this.costReducers = [];
        this.redrawBonus = 0;
        this.control = 0;
        this.stash = 0;
        this.maxInfByLocation = 999;
        this.ghostrockSources = [new GhostRockSource(this)];
        this.timerSettings = user.settings.timerSettings || {};
        this.timerSettings.windowTimer = user.settings.windowTimer;
        this.shuffleArray = shuffle;
        this.availableGrifterActions = 1;
        this.currentCheck = false;
        this.resetCheatinResInfo();

        this.createAdditionalPile('out of game');
        this.promptState = new PlayerPromptState();
        this.options = new ReferenceConditionalSetProperty();
    }

    get casualties() {
        if(this.currentCasualties < 0) {
            return 0;
        }
        return this.currentCasualties;
    }

    set casualties(value: number) {
        this.currentCasualties = value;
    }

    get ghostrock() {
        return this.stash || 0;
    }

    set ghostrock(value: number) {
        this.stash = value;
    }

    getFaction() {
        if(!this.outfit) {
            return '';
        }
        return this.outfit.gang_code.length && this.outfit.gang_code[0];
    }

    modifyCasualties(amount: number) {
        this.currentCasualties += amount;
    }

    createAdditionalPile(name: string, properties: Partial<AdditionalPile> = {}) {
        this.additionalPiles[name] = Object.assign({cards: [] as DrawCard[]}, properties);
    }

    createCard(codeOrName: string): DrawCard | false | undefined {
        const card = Object.values(this.game.cardData).find(c => {
            return c.title.toLowerCase() === codeOrName.toLowerCase() || c.code === codeOrName;
        });

        if(!card) {
            return false;
        }

        const deck = new Deck({});
        return deck.createCard(this, card);
    }

    placeToken(codeOrName: string, gamelocation: string, properties: {facedown?: boolean; booted?: boolean} = {}) {
        let updatedCodeOrName = codeOrName;
        if(codeOrName.toLowerCase() === 'gunslinger') {
            updatedCodeOrName = this.game.isLegacy() ? '01146' : '24261';
        }
        if(codeOrName.toLowerCase() === 'ancestor spirit') {
            updatedCodeOrName = this.game.isLegacy() ? '09041' : '24260';
        }
        const token = this.createCard(updatedCodeOrName);
        if(!token) {
            throw new TypeError('Unknown token card');
        }
        this.game.allCards.push(token);
        token.facedown = !!properties.facedown;
        token.booted = !!properties.booted;
        if(!(token instanceof DudeClass)) {
            throw new TypeError('Token placement requires a dude token');
        }
        token.moveToLocation(gamelocation);
        this.moveCard(token, 'play area');
        token.applyPersistentEffects();
        token.controller = this;
        return token;
    }

    isSpectator() {
        return false;
    }

    getOpponent(): Player | EmptyOpponent {
        const opponents = this.game.getOpponents(this);
        if(opponents.length === 0) {
            return {
                name: 'test player',
                isCheatin: () => false,
                modifyGhostRock: () => true,
                equals: (player: {name?: string}) => player.name === 'test player',
                cardsInPlay: [],
                drawDeck: [],
                hand: [],
                deadPile: []
            };
        }
        return opponents[0];
    }

    getNumberOfDiscardsAtNightfall() {
        return this.discardNumber < 0 ? 0 : this.discardNumber;
    }

    isCardUuidInList(list: {any(predicate: (card: DrawCard) => unknown): boolean}, card: DrawCard) {
        return list.any(c => {
            return c.uuid === card.uuid;
        });
    }

    areCardsSelected() {
        return this.cardsInPlay.some(card => {
            return card.selected;
        });
    }

    removeCardByUuid(list: DrawCard[], uuid: string) {
        return list.filter(card => card.uuid !== uuid);
    }

    addLocation(location: Location.GameLocation<DudeCard, Game, import('./locationcard.js')>) {
        this.locations.push(location);
    }

    findCardByUuidInAnyList(uuid: string) {
        return this.findCardByUuid(this.allCards, uuid);
    }

    findCardByUuid(list: DrawCard[] | undefined, uuid: string) {
        return this.findCard(list, card => card.uuid === uuid);
    }

    findCardInPlayByUuid(uuid: string) {
        return this.findCard(this.cardsInPlay, card => card.uuid === uuid);
    }

    findCard(cardList: DrawCard[] | undefined, predicate: (card: DrawCard) => unknown): DrawCard | undefined {
        const cards = this.findCards(cardList, predicate);
        if(!cards || cards.length === 0) {
            return undefined;
        }

        return cards[0];
    }

    findCards(cardList: DrawCard[] | undefined, predicate: (card: DrawCard) => unknown): DrawCard[] | undefined {
        if(!cardList) {
            return;
        }

        let cardsToReturn: DrawCard[] = [];

        cardList.forEach(card => {
            if(!cardsToReturn.includes(card) && predicate(card)) {
                cardsToReturn.push(card);
            }

            if(card.attachments) {
                cardsToReturn = cardsToReturn.concat(
                    card.attachments.filter(att => !cardsToReturn.includes(att) && predicate(att)));
            }

            return cardsToReturn;
        });

        return cardsToReturn;
    }

    getNumberOfCardsInPlay(predicateOrMatcher: CardCondition<DrawCard, undefined>) {
        const predicate = typeof(predicateOrMatcher) === 'function'
            ? predicateOrMatcher
            : (card: DrawCard) => CardMatcher.isMatch(card, predicateOrMatcher);
        return this.game.allCards.reduce((num, card) => {
            if(card.controller.equals(this) && card.location === 'play area' && predicate(card, undefined)) {
                return num + 1;
            }

            return num;
        }, 0);
    }

    isCardInPlayableLocation(card: DrawCard, playingType: PlayingType | undefined) {
        const playableLocations = [PlayingTypes.Shoppin, PlayingTypes.Play].map(playingType =>
            new PlayableLocation<DrawCard>(playingType, card => !!card.controller.equals(this) && card.location === 'hand'));
        if(playingType === PlayingTypes.Combo) {
            playableLocations.push(new PlayableLocation<DrawCard>(playingType, card =>
                !!card.controller.equals(this) && (card.location === 'hand' || card.location === 'discard pile')));
        }
        return playableLocations.some(location => location.playingType === playingType && location.contains(card));
    }

    modifyGhostRock(amount: number) {
        // safety reset in case some bug will set ghostrock to null or NaN
        if(!this.ghostrock) {
            this.ghostrock = 0;
        }
        if(amount > 0 && this.cannotGainGhostRock) {
            this.game.addMessage('{0} cannot gain GR', this);
            return;
        }

        this.ghostrock += amount;

        if(this.ghostrock < 0) {
            amount += -this.ghostrock;
            this.ghostrock = 0;
        }
        this.game.raiseEvent('onStatChanged', { player: this, stat: 'ghostrock', amount });

        return amount;
    }

    resetCheatinResInfo() {
        this.maxAllowedCheatin = 1;
        this.numCheatinPlayed = 0;
    }

    incrementCheatinResPlayed() {
        this.numCheatinPlayed += 1;
    }

    canPlayCheatinResolution() {
        if(this.maxAllowedCheatin <= this.numCheatinPlayed) {
            return false;
        }
        return this.getOpponent().isCheatin();
    }

    isCheatin() {
        const rank = this.getHandRank();
        return rank && rank.cheatin;
    }

    getNumCardsToDraw(amount: number) {
        let numCards = amount;

        if(numCards > this.drawDeck.length) {
            numCards = this.drawDeck.length;
        }

        return numCards;
    }

    discardDrawHand() {
        this.game.raiseEvent('onDrawHandDiscarded', { player: this }, () => {
            if(this.drawHandRevealed) {
                this.drawHand.forEach(card => {
                    if(card.getType() === 'joker' && !HereticJokerCodes.some(code => code === card.code)) {
                        this.game.resolveGameAction(GameActions.aceCard({ card: card }));
                    }
                });
            }
            const handToDiscard = this.drawHand.filter(card =>
                card.getType() !== 'joker' || HereticJokerCodes.some(code => code === card.code));
            this.discardCards(handToDiscard, discardedCards => {
                this.game.raiseEvent('onAfterDrawHandDiscarded', { discardedCards: discardedCards });
            });

            this.drawHand = [];
            this.drawHandRevealed = false;
            this.drawHandSelected = false;
            this.handResult = new HandResult(undefined, false);
        });
    }

    resetPass() {
        this.pass = false;
    }

    revealDrawHand() {
        this.drawHandRevealed = true;
        this.determineHandResult('reveals');
    }

    pokerCards(cards: DrawCard[]): (DrawCard & import('./types/poker.js').PokerCard)[] {
        if(!cards.every((card): card is DrawCard & import('./types/poker.js').PokerCard => typeof card.code === 'string' && typeof card.getType() === 'string')) {
            throw new TypeError('Poker evaluation requires registered cards');
        }
        return cards;
    }

    requireHandRank() {
        const rank = this.getHandRank();
        if(!rank) {
            throw new TypeError('Player hand result is not initialized');
        }
        return rank;
    }

    determineHandResult(handResultText = 'reveals', doWorst = false) {
        const doLowest = this.game.currentPhase === PhaseNames.Gambling ? !doWorst : doWorst;
        if(this.drawHand.length > 1) {
            this.handResult = new HandResult(this.pokerCards(this.drawHand), doLowest, false);
        }

        const cheatin = this.isCheatin() ? 'Cheatin\' ' : '';
        let handText = '';
        if(handResultText === 'reveals') {
            handText = ' - ' + this.drawHand.reduce((handText, card) => {
                if(card.getType() === 'joker') {
                    return handText + 'Joker | ';
                }
                return handText + `${card.getValueText()} of ${card.suit} | `;
            }, '');
        }
        let specialJokerText = Number(this.requireHandRank().jokerMod) > 0 ? '+' : '';
        if(this.requireHandRank().specialJoker) {
            specialJokerText += `${this.requireHandRank().jokerMod} ${this.requireHandRank().specialJoker?.title}`;
        }
        this.game.addMessage('{0} {1} {2}{3} (Rank {4}{5}){6}', this, handResultText, cheatin,
            this.requireHandRank().rankName, this.requireHandRank().rank, specialJokerText, handText);
        this.game.raiseEvent('onHandResultDetermined', { player: this });
    }

    drawCardsToHand(numCards: number = 1, context?: EngineFrame | null, reason?: string): EventNode {
        return this.game.resolveGameAction(GameActions.drawCards({
            player: this,
            amount: numCards,
            target: 'hand',
            reason
        }), this.createContext(context));
    }

    drawCardsToDrawHand(numCards: number = 1, context?: EngineFrame | null, reason?: string): ReturnType<typeof import('./GameActions/DrawCards.js').createEvent> | import('./NullEvent.js')<ReturnType<typeof import('./GameActions/DrawCards.js').createEvent>> {
        return this.game.resolveGameAction(GameActions.drawCards({
            player: this,
            amount: numCards,
            target: 'draw hand',
            reason
        }), this.createContext(context));
    }

    searchDrawDeck(limit: number | ((card: DrawCard) => unknown), predicate: (card: DrawCard) => unknown = () => true) {
        let cards = this.drawDeck;

        if(typeof(limit) === 'function') {
            predicate = limit;
        } else {
            if(limit > 0) {
                cards = this.drawDeck.slice(0, limit);
            } else {
                cards = this.drawDeck.slice(limit);
            }
        }

        return cards.filter(predicate);
    }

    shuffleDrawDeck() {
        this.drawDeck = this.shuffleArray(this.drawDeck);
    }

    shuffleDiscardToDrawDeck(onlyShuffleDiscardedCards = false) {
        if(this.discardPile.length > 0) {
            if(onlyShuffleDiscardedCards) {
                this.discardPile = this.shuffleArray(this.discardPile);
            }
            this.discardPile.forEach(card => {
                this.moveCard(card, 'draw deck', { bottom: onlyShuffleDiscardedCards });
            });

            if(!onlyShuffleDiscardedCards) {
                this.shuffleDrawDeck();
            }
            this.game.addAlert('info', '{0} shuffles their discard pile to make a draw deck', this);
        }
    }

    discardFromDrawDeck(number: number, callback: CardCallback = () => true, options: object = {}) {
        number = Math.min(number, this.drawDeck.length);

        const cards = this.drawDeck.slice(0, number);
        this.discardCards(cards, discarded => {
            callback(discarded);
        }, options);
    }

    discardFromHand(number: number = 1, callback: CardCallback = () => true, options: DiscardOptions = {}, context?: EngineFrame | null) {
        const defaultOptions = {
            discardExactly: false
        };
        const updatedOptions = Object.assign(defaultOptions, options);
        const discardContext = options.required ? this.createContext(context) : undefined;
        const eligible = (card: DrawCard) => card.location === 'hand' && card.controller.equals(this) &&
            (!options.condition || !!options.condition(card)) &&
            (!options.required || GameActions.discardCard({card, options}).allow(discardContext));
        this.game.promptForSelect(this, {
            promptTitle: updatedOptions.title,
            numCards: number,
            multiSelect: true,
            activePromptTitle: updatedOptions.activePromptTitle ||
                number > 1 ? 'Select cards to discard' : 'Select a card to discard',
            waitingPromptTitle: updatedOptions.waitingPromptTitle || 'Waiting for opponent to discard card(s)',
            cardCondition: card => card instanceof DrawCardClass && eligible(card),
            onCancel: () => !options.required || !this.hand.some(eligible),
            onSelect: (p, cards) => {
                if(!Array.isArray(cards) || !cards.every((card): card is DrawCard => card instanceof DrawCardClass)) {
                    return false;
                }
                if(updatedOptions.discardExactly && cards.length !== number) {
                    return false;
                }
                this.discardCards(cards, discarded => {
                    callback(discarded);
                }, updatedOptions, context);
                return true;
            },
            source: updatedOptions.source
        });
    }

    redrawFromHand(number: number = 1, callback: CardCallback = () => true, options: DiscardOptions = {}, context?: EngineFrame | null) {
        this.discardFromHand(number, discardedCards => {
            this.drawCardsToHand(discardedCards.length, context).thenExecute(() => callback(discardedCards));
        }, options, context);
    }

    discardAtRandom(number: number, callback: CardCallback = () => true, showMessage = true) {
        const toDiscard = Math.min(number, this.hand.length);
        const cards: DrawCard[] = [];

        if(toDiscard <= 0) {
            return false;
        }

        while(cards.length < toDiscard) {
            const cardIndex = MathHelper.randomInt(this.hand.length);

            const card = this.hand[cardIndex];
            if(!cards.includes(card)) {
                cards.push(card);
            }
        }

        this.discardCards(cards, discarded => {
            if(showMessage) {
                this.game.addMessage('{0} discards {1} at random', this, discarded);
            }
            callback(discarded);
        });

        return true;
    }

    resetCardPile(pile: DrawCard[]) {
        for(const card of pile) {
            if(pile !== this.cardsInPlay || !this.requireCardsBeforeSetup().includes(card)) {
                card.moveTo('draw deck');
                this.drawDeck.push(card);
            }
        }
    }

    resetDrawDeck() {
        this.resetCardPile(this.hand);
        this.hand = [];

        this.resetCardPile(this.cardsInPlay);
        this.cardsInPlay = this.cardsInPlay.filter(card => this.requireCardsBeforeSetup().includes(card));

        this.resetCardPile(this.discardPile);
        this.discardPile = [];

        this.resetCardPile(this.deadPile);
        this.deadPile = [];
    }

    prepareDecks() {
        const deck = new Deck(this.deck);
        const preparedDeck = deck.prepare(this);
        this.legend = preparedDeck.legend;
        this.outfit = preparedDeck.outfit;
        this.drawDeck = preparedDeck.drawCards;
        this.allCards = preparedDeck.allCards;
        this.startingPosse = preparedDeck.starting;
        //TODO M2 should add allCards also here?
        this.preparedDeck = preparedDeck;
    }

    requireOutfit(): OutfitCard {
        if(!this.outfit) {
            throw new TypeError('Player outfit is not prepared');
        }
        return this.outfit;
    }

    requireCardsBeforeSetup(): DrawCard[] {
        if(!this.cardsInPlayBeforeSetup) {
            throw new TypeError('Starting card snapshot is not initialized');
        }
        return this.cardsInPlayBeforeSetup;
    }

    addOutfitToTown() {
        //Maybe we don't need to manage a TownSquare object, just treat
        //it as abstract adjacency direction.
        //this.game.townsquare.attach(this.requireOutfit().uuid, this.name);

        const outfit = new Location.GameLocation<DudeCard, Game, import('./locationcard.js')>(this.game, this.requireOutfit(), null, 0);
        this.locations.push(outfit);
        this.moveCard(this.requireOutfit(), 'play area');
    }

    attachLegendToOutfit() {
        this.attach(this.legend, this.requireOutfit(), 'attachLegend');
    }

    getOutfitCard(): DrawCard {
        const card = this.outfit?.locationCard;
        if(!card || card.getType() === 'townsquare') {
            throw new TypeError('Player outfit is not on the board');
        }
        if(!(card instanceof DrawCardClass)) {
            throw new TypeError('Player outfit requires a physical card');
        }
        return card;
    }

    initialise() {
        this.prepareDecks();

        this.addOutfitToTown();

        this.ghostrock = this.requireOutfit().wealth || 0;
        if(this.legend) {
            this.attachLegendToOutfit();
            this.ghostrock += Number(this.legend.wealth);
        }
        this.handResult = new HandResult();
    }

    redrawToHandSize(reason?: string) {
        this.drawCardsToHand(this.handSize - this.hand.length, null, reason);
    }

    isOverHandsizeLimit() {
        return this.handSize < this.hand.length;
    }

    createOutfitAndLegend() {
        const deck = new Deck(this.deck);
        this.outfit = deck.createOutfitCard(this);
        this.legend = deck.createLegendCard(this);
    }

    addCostReducer(reducer: ManagedReducer) {
        if(!this.costReducers.includes(reducer)) {
            this.costReducers.push(reducer);
        }
    }

    removeCostReducer(reducer: ManagedReducer) {
        if(this.costReducers.includes(reducer)) {
            reducer.unregisterEvents();
            this.costReducers = this.costReducers.filter(r => r !== reducer);
        }
    }

    getCostReduction(playingType: PlayingType | undefined, card: DrawCard, context?: unknown) {
        const matchingReducers = this.costReducers.filter(reducer => reducer.canReduce(playingType, card, context));
        const reduction = matchingReducers.reduce((memo, reducer) => reducer.getAmount(card) + memo, 0);
        return reduction;
    }

    getReducedCost(playingType: PlayingType | undefined, card: DrawCard, context?: unknown) {
        const baseCost = this.getBaseCost(playingType, card);
        const reducedCost = Number(baseCost) - this.getCostReduction(playingType, card, context);
        return Math.max(reducedCost, card.getMinCost());
    }

    getBaseCost(playingType: PlayingType | undefined, card: DrawCard) {
        return card.getCost();
    }

    addGhostRockSource(source: GhostRockSource) {
        this.ghostrockSources.unshift(source);
    }

    removeGhostRockSource(source: GhostRockSource) {
        this.ghostrockSources = this.ghostrockSources.filter(s => s !== source);
    }

    getSpendableGhostRockSources(spendParams: Partial<GhostRockSpend<unknown, unknown>> & {source?: DrawCard}) {
        const activePlayer = spendParams.activePlayer || this.game.currentAbilityContext && this.game.currentAbilityContext.player || this;
        const defaultedSpendParams = Object.assign({ activePlayer: activePlayer, playingType: PlayingTypes.Ability }, spendParams);
        return this.ghostrockSources.filter(source => source.allowSpendingFor(defaultedSpendParams));
    }

    getSpendableGhostRock(spendParams: Partial<GhostRockSpend<unknown, unknown>> & {source?: DrawCard} = {}) {
        const validSources = this.getSpendableGhostRockSources(spendParams);
        return validSources.reduce((sum, source) => sum + source.ghostrock, 0);
    }

    markUsedReducers(playingType: PlayingType | undefined, card: DrawCard, context?: unknown) {
        const matchingReducers = this.costReducers.filter(reducer => reducer.canReduce(playingType, card, context));
        for(const reducer of matchingReducers) {
            reducer.markUsed();
            if(reducer.isExpired()) {
                this.removeCostReducer(reducer);
            }
        }
        return matchingReducers;
    }

    isAced(card: DrawCard, checkSelf = true) {
        return card.isUnique() && this.deadPile.some(c => c.title === card.title && (checkSelf || c !== card));
    }

    playablePlayActions(card: DrawCard, playType: PlayingType | undefined, context?: PlayContext | null): PlayAction[] {
        const cardToUpgrade = this.findUpgrade(card);
        if(!context) {
            context = new AbilityContext<Game, Player, DrawCard, NonNullable<PlayContext['ability']>, import('./types/cardCosts.js').EngineAbilityCosts, Record<string, CardTarget>>({
                game: this.game,
                player: this,
                source: card,
                cardToUpgrade: cardToUpgrade || undefined
            });
        } else {
            context.cardToUpgrade = cardToUpgrade || undefined;
        }
        return card.getPlayActions(playType).filter(action =>
            action.meetsRequirements(context) && action.canPayCosts(context) && action.canResolveTargets(context));
    }

    playCard(card: DrawCard | undefined, arg?: PlayingType, options: object = {}) {
        if(!card) {
            return false;
        }

        const context = new AbilityContext<Game, Player, DrawCard, NonNullable<PlayContext['ability']>, import('./types/cardCosts.js').EngineAbilityCosts, Record<string, CardTarget>>({
            game: this.game,
            player: this,
            source: card
        });
        const playActions = this.playablePlayActions(card, arg, context);
        if(playActions.length === 0) {
            return false;
        }
        playActions.forEach(playAction => Object.assign(playAction.options || {}, { options }));

        if(playActions.length === 1) {
            context.ability = playActions[0];
            this.game.resolveAbility(playActions[0], context);
        } else {
            this.game.queueStep(new PlayActionPrompt(this.game, this, playActions, context));
        }

        return true;
    }

    getPossibleComboCard() {
        const kfDudes = this.cardsInPlay.filter(card => card instanceof DudeClass && card.isKungFu());
        if(!kfDudes) {
            return;
        }
        for(const kfDude of kfDudes) {
            const techniqueCards = kfDude.getAttachmentsByKeywords(['technique']);
            if(techniqueCards && techniqueCards.length > 0) {
                return techniqueCards.find(techCard => techCard instanceof TechniqueCardClass && techCard.isTaoTechnique() && !techCard.booted);
            }
        }
    }

    checkAndPerformCombo() {
        const comboCard = this.getPossibleComboCard();
        if(!comboCard) {
            return;
        }
        this.bootCard(comboCard);
        if(!(comboCard instanceof TechniqueCardClass) || !(comboCard.parent instanceof DudeClass)) {
            return;
        }
        const comboAbility = comboCard.getComboAbility();
        if(!comboAbility) {
            return;
        }
        const comboContext = comboAbility.createContext(this);
        comboContext.kfDude = comboCard.parent;
        comboContext.comboNumber = comboCard.parent.getAttachmentsByKeywords(['technique']).length - 1;
        comboAbility.performCombo(comboContext);
    }

    isAllowed(card: unknown, triggerPlayer: string = 'controller') {
        if(typeof card !== 'object' || card === null || !('owner' in card) || !('controller' in card)) {
            return false;
        }
        const owner = card.owner;
        const controller = card.controller;
        if(typeof owner !== 'object' || owner === null || !('equals' in owner) || typeof owner.equals !== 'function' || typeof controller !== 'object' || controller === null || !('equals' in controller) || typeof controller.equals !== 'function') {
            return false;
        }
        if(triggerPlayer === 'any') {
            return true;
        }
        if(triggerPlayer === 'owner') {
            return !!owner.equals(this);
        }
        return !!controller.equals(this) || ('canUseControllerAbilities' in card && typeof card.canUseControllerAbilities === 'function' && !!card.canUseControllerAbilities(this));
    }

    hasCardsToDraw() {
        return this.drawDeck.length || this.discardPile.length;
    }

    canTrigger(card: object) {
        return !this.triggerRestrictions.some(restriction => restriction(card));
    }

    canPlay(card: DrawCard, playingType: PlayingType = PlayingTypes.Play) {
        return !this.playCardRestrictions.some(restriction => restriction(card, playingType));
    }

    canPutIntoPlay(card: DrawCard, params: CorePutIntoPlayOptions = {}) {
        if(card.location === 'discard pile' && this.cardsCannotLeaveDiscard(params.context)) {
            this.game.addMessage('{0} cannot put {1} into play because cards cannot leave discard pile', this, card);
            return false;
        }

        if(card.getType() === 'action') {
            return false;
        }

        if(!params.isEffectExpiration && !this.canPlay(card, params.playingType)) {
            return false;
        }

        if(card.hasKeyword('gadget') && params.playingType === PlayingTypes.Shoppin) {
            const availableScientist = this.cardsInPlay.find(searchCard =>
                searchCard instanceof DudeClass && searchCard.canPerformSkillOn(card) && !searchCard.booted && searchCard.isInControlledLocation());
            if(!availableScientist) {
                return false;
            }
        }

        if(params.ignoreTotemPlantingRequirements && (!params.targetParent || !this.canAttach(card, params.targetParent, params.playingType || PlayingTypes.Play, true))) {
            return false;
        }

        if(params.context && params.context.cardToUpgrade) {
            return true;
        }

        return this.canControl(card, true);
    }

    canControl(card: DrawCard, puttingIntoPlay = false) {
        if(!card.isUnique()) {
            return true;
        }

        if(this.isAced(card, !puttingIntoPlay)) {
            return false;
        }

        if(card.owner === this) {
            return !this.game.anyCardsInPlay(c =>
                c !== card &&
                c.title === card.title &&
                c.owner === this &&
                !c.facedown
            );
        }

        return true;
    }

    putIntoPlay(card: DrawCard, params: CorePutIntoPlayOptions = {}) {
        const defaultParams = {
            originalLocation: card.location,
            playingType: params.playingType || PlayingTypes.Play,
            target: params.targetLocationUuid || '',
            context: params.context || {},
            booted: !!params.booted
        };
        const updatedParams = Object.assign(params, defaultParams);
        const onAttachCompleted = (card: DrawCard, target: AttachmentHost, params: CorePutIntoPlayOptions) => {
            if(params.playingType === PlayingTypes.Shoppin) {
                this.game.addMessage('{0} does Shoppin\' to attach {1} to {2}{3}', this, card, target, costText);
            } else {
                this.game.addMessage('{0} brings into play {1} attaching it to {2}{3}', this, card, target, costText);
            }
            this.entersPlay(card, params);
        };

        if(!updatedParams.force && !this.canPutIntoPlay(card, updatedParams)) {
            return;
        }

        card.facedown = false;
        card.booted = params.playingType !== PlayingTypes.Setup && !!card.entersPlayBooted || !!updatedParams.booted;
        let costText = '';
        if(updatedParams.context.costs && updatedParams.context.costs.ghostrock !== undefined && updatedParams.context.costs.ghostrock !== null) {
            costText = ', costing ' + updatedParams.context.costs.ghostrock + ' GR';
        }
        switch(card.getType()) {
            case 'spell':
            case 'goods':
                if(updatedParams.playingType === PlayingTypes.Shoppin) {
                    const target = updatedParams.context.target;
                    if(target instanceof DrawCardClass) {
                        updatedParams.targetParent = target;
                    } else if(target === this.game.townsquare.locationCard) {
                        updatedParams.targetParent = this.game.townsquare.locationCard;
                    }
                }
                if(updatedParams.targetParent && this.attach(card, updatedParams.targetParent, updatedParams.playingType, (attachment, target) =>
                    onAttachCompleted(attachment, target, updatedParams), updatedParams.scientist, updatedParams.ignoreTotemPlantingRequirements)) {
                    break;
                }
                if(!updatedParams.ignoreTotemPlantingRequirements) {
                    this.game.queueStep(new AttachmentPrompt(this.game, this, card, updatedParams, (attachment, target, params) =>
                        onAttachCompleted(attachment, target, params)));
                }
                break;
            case 'dude':
                if(!isDudeCard(card)) {
                    throw new TypeError('A dude requires its engine subtype');
                }
                if(updatedParams.context && updatedParams.context.cardToUpgrade) {
                    const upgrade = updatedParams.context.cardToUpgrade;
                    if(!(upgrade instanceof DudeClass)) {
                        throw new TypeError('Only dudes can be upgraded');
                    }
                    upgrade.upgrade(card);
                    this.game.addMessage('{0} replaces {1} with {2}', this, updatedParams.context.cardToUpgrade, card);
                } else {
                    const putIntoPlayFunc = (target: string) => {
                        card.moveToLocation(target);
                        this.moveCard(card, 'play area');
                        this.entersPlay(card, updatedParams);
                        if(updatedParams.playingType === PlayingTypes.Shoppin) {
                            this.game.addMessage('{0} does Shoppin\' to hire {1}{2}', this, card, costText);
                        } else if(this.game.currentPhase !== 'setup') {
                            this.game.addMessage('{0} brings into play dude {1}{2}', this, card, costText);
                        }
                    };
                    if(card.isGadget() && this.game.currentPhase !== 'setup' && updatedParams.playingType !== PlayingTypes.Drop) {
                        this.inventGadget(card, updatedParams.scientist, (context, scientist) => {
                            putIntoPlayFunc(scientist.gamelocation);
                        }, scientist => scientist.locationCard.controller.equals(this));
                    } else {
                        const target = updatedParams.target === '' ? this.requireOutfit().uuid : updatedParams.target;
                        putIntoPlayFunc(target);
                    }
                }
                break;
            case 'deed': {
                if(!isDeedCard(card)) {
                    throw new TypeError('A deed requires its engine subtype');
                }
                const putIntoPlayFunc = () => {
                    this.addDeedToStreet(card, updatedParams, updatedParams.target, costText);
                };
                if(card.isGadget() && this.game.currentPhase !== 'setup' && updatedParams.playingType !== PlayingTypes.Drop) {
                    this.inventGadget(card, updatedParams.scientist, () => {
                        putIntoPlayFunc();
                    });
                } else {
                    putIntoPlayFunc();
                }
                break;
            }
            default:
                //empty
        }
    }

    entersPlay(card: DrawCard, params: CorePutIntoPlayOptions) {
        if(!card.controller.equals(this)) {
            card.controller.allCards = (card.controller.allCards || []).filter(c => c !== card);
            if(!this.allCards) {
                throw new TypeError('Player deck is not prepared');
            }
            this.allCards.push(card);
        }
        card.controller = this;
        card.entersPlay();
        card.applyPersistentEffects();
        if(!params.context || !params.context.cardToUpgrade) {
            this.game.raiseEvent('onCardEntersPlay', {
                card: card,
                player: this,
                originalLocation: params.originalLocation,
                playingType: params.playingType,
                target: params.target,
                context: params.context
            });
        }
    }

    findUpgrade(card: DrawCard) {
        if(card.getType() !== 'dude') {
            return false;
        }
        const getTitle = (rawTitle: string = '') => {
            const pattern = '(.+)[ ]?\\(Exp\\.[0-9]\\)?';
            const match = rawTitle.match(pattern);
            if(match) {
                return match[1].trim();
            }
            return rawTitle;
        };
        const cardTitle = getTitle((card.title || '').trim());

        return this.cardsInPlay.find(cardInPlay => {
            if(getTitle(cardInPlay.title) === cardTitle) {
                const cardInPlayExp = cardInPlay.keywords.getExperienceLevel();
                const cardToPlayExp = card.keywords.getExperienceLevel();
                return Math.abs(Number(cardInPlayExp) - Number(cardToPlayExp)) === 1;
            }
            return false;
        });
    }

    inventGadget(gadget: DrawCard, scientist: DudeCard | null | undefined = undefined, successHandler: InventHandler = () => true, scientistCondition: (dude: DudeCard) => unknown = () => true) {
        if(!scientist) {
            this.selectScientistToInvent(gadget, successHandler, scientistCondition);
        } else {
            this.pullToInvent(scientist, gadget, successHandler);
        }
    }

    /** @param {(dude: import('./dudecard.js')) => unknown} [scientistCondition] */
    selectScientistToInvent(gadget: DrawCard, successHandler: InventHandler, scientistCondition: (dude: DudeCard) => unknown = () => true) {
        this.game.promptForSelect(this, {
            activePromptTitle: 'Select a dude to invent ' + gadget.title,
            waitingPromptTitle: 'Waiting for opponent to select dude',
            cardCondition: card => card instanceof DudeClass && card.location === 'play area' &&
                card.controller.equals(this) &&
                !card.cannotInventGadgets() &&
                (!card.booted || gadget.canBeInventedWithoutBooting()) &&
                card.canPerformSkillOn(gadget) &&
                !!scientistCondition(card),
            cardType: 'dude',
            onSelect: (player, card) => {
                if(!(card instanceof DudeClass)) {
                    return false;
                }
                this.pullToInvent(card, gadget, successHandler);
                return true;
            }
        });
    }

    pullToInvent(scientist: DudeCard, gadget: DrawCard, successHandler: InventHandler) {
        const getPullProperties = (scientist: DudeCard, bootedToInvent: boolean): PullProperties => {
            return {
                successHandler: context => {
                    this.game.addMessage('{0} successfuly invents {1} using {2} ( skill rating {3})',
                        this, gadget, scientist, context.pull?.pullBonus);
                    this.game.raiseEvent('onGadgetInvented', { gadget, scientist, context }, event => {
                        successHandler(event.context, event.scientist);
                    });
                },
                failHandler: context => {
                    this.game.raiseEvent('onGadgetInventFailed', { gadget, scientist, context });
                    this.game.addMessage('{0} fails to invent {1} using {2} ( skill rating {3})',
                        this, gadget, scientist, context.pull?.pullBonus);
                    this.moveCard(gadget, 'discard pile');
                },
                source: gadget,
                pullingDude: scientist,
                bootedToInvent
            };
        };
        let bootedToInvent = false;
        if(!gadget.canBeInventedWithoutBooting()) {
            this.bootCard(scientist);
            bootedToInvent = true;
        }
        this.game.raiseEvent('onGadgetInventing', { gadget, scientist, bootedToInvent }, event => {
            this.pullForSkill(event.gadget.difficulty, event.scientist.getSkillForCard(event.gadget),
                getPullProperties(event.scientist, event.bootedToInvent));
        });
    }

    canAttach(attachment: DrawCard, card: AttachmentHost, playingType: PlayingType | 'attachLegend', ignoreTotemPlantingRequirements = false) {
        if(!attachment || !card || card === attachment) {
            return false;
        }

        if(card.location !== 'play area' && !(new Set<string>([PlayingTypes.Technique, PlayingTypes.ValidityCheck])).has(playingType)) {
            return false;
        }

        if(!attachment.canAttach(this, card, playingType === 'attachLegend' ? undefined : playingType, ignoreTotemPlantingRequirements)) {
            return false;
        }

        if(playingType === PlayingTypes.Shoppin) {
            const location = card instanceof DrawCardClass ? card.locationCard : card;
            if(!location.controller.equals(attachment.controller)) {
                return false;
            }
            if(card.booted && (attachment.getType() !== 'spell' || !attachment.isTotem()) && !attachment.isImprovement()) {
                return false;
            }
        }

        return true;
    }

    attach(attachment: DrawCard | undefined, card: AttachmentHost, playingType: PlayingType | 'attachLegend', attachCallback?: (attachment: DrawCard, target: AttachmentHost, playingType: PlayingType | 'attachLegend') => unknown, defaultScientist?: DudeCard, ignoreTotemPlantingRequirements = false) {
        if(!card || !attachment || !this.canAttach(attachment, card, playingType, ignoreTotemPlantingRequirements)) {
            return false;
        }

        if(attachment.getType() !== 'legend' && attachment.isGadget() &&
            (new Set<string>([PlayingTypes.Shoppin, PlayingTypes.Ability, PlayingTypes.Play])).has(playingType) &&
            !attachment.doesNotHaveToBeInvented() &&
            attachment.location !== 'play area') {
            const scientist = defaultScientist ||
                (playingType === PlayingTypes.Shoppin && !attachment.isImprovement() && card instanceof DudeClass ? card : null);
            this.inventGadget(attachment, scientist, () => this.performAttach(attachment, card, playingType, attachCallback));
        } else {
            this.performAttach(attachment, card, playingType, attachCallback);
        }

        return true;
    }

    performAttach(attachment: DrawCard, card: AttachmentHost, playingType: PlayingType | 'attachLegend', attachCallback?: (attachment: DrawCard, target: AttachmentHost, playingType: PlayingType | 'attachLegend') => unknown) {
        const originalLocation = attachment.location;
        const originalParent = attachment.parent;

        if(card instanceof DrawCardClass && !attachment.controller.equals(card.controller)) {
            this.game.takeControl(card.controller, attachment);
        }

        if(originalLocation !== card.location && playingType !== PlayingTypes.Upgrade) {
            attachment.owner.removeCardFromPile(attachment);
        }

        if(originalParent) {
            originalParent.removeAttachment(attachment);
        }
        if(originalLocation !== 'play area') {
            attachment.owner.cardsInPlay.push(attachment);
        }
        attachment.moveTo('play area', true, card);
        card.attachments.push(attachment);
        if(attachCallback) {
            attachCallback(attachment, card, playingType);
        }
        if(playingType === PlayingTypes.Trading) {
            attachment.traded = true;
        }

        this.game.queueSimpleStep(() => {
            attachment.applyPersistentEffects();
        });

        if(playingType !== PlayingTypes.Upgrade && playingType !== PlayingTypes.Chatcommand) {
            const event = new AtomicEvent();
            if(originalLocation === 'hand') {
                event.addChildEvent(new Event('onCardLeftHand', { player: this, card: card }));
            }

            event.addChildEvent(new Event('onCardAttached', { attachment: attachment, target: card }));

            this.game.resolveEvent(event);
        }
    }

    setDrawDeckVisibility(value: boolean) {
        this.showDeck = value;
    }

    getSourceList(source: string | undefined) {
        switch(source) {
            case 'being played':
                return this.beingPlayed;
            case 'hand':
                return this.hand;
            case 'draw hand':
                return this.drawHand;
            case 'draw deck':
                return this.drawDeck;
            case 'discard pile':
                return this.discardPile;
            case 'dead pile':
                return this.deadPile;
            case 'play area':
                return this.cardsInPlay;
            default:
                if(source && this.additionalPiles[source]) {
                    return this.additionalPiles[source].cards;
                }
        }
    }

    updateSourceList(source: string, targetList: DrawCard[]) {
        switch(source) {
            case 'being played':
                this.beingPlayed = targetList;
                return;
            case 'hand':
                this.hand = targetList;
                break;
            case 'draw hand':
                this.drawHand = targetList;
                break;
            case 'draw deck':
                this.drawDeck = targetList;
                break;
            case 'discard pile':
                this.discardPile = targetList;
                break;
            case 'dead pile':
                this.deadPile = targetList;
                break;
            case 'play area':
                this.cardsInPlay = targetList;
                break;
            default:
                if(source && this.additionalPiles[source]) {
                    this.additionalPiles[source].cards = targetList;
                }
        }
    }

    startPosse() {
        this.hand.forEach(card => {
            if(!(new Set<string | undefined>(['goods', 'spell', 'action', 'joker'])).has(card.getType())) {
                this.game.drop(this.name, card.uuid, 'play area', this.requireOutfit().uuid);
                const reducedCost = this.getReducedCost('setup', card, this.createContext());
                this.ghostrock -= reducedCost;
            }
        });

        this.posse = true;
        this.readyToStart = true;
    }

    receiveProduction() {
        const producers = this.game.findCardsInPlay(card => Number(card.production) > 0);
        const production = producers.reduce((memo, card) => {
            if(card instanceof LocationCardClass ? card.productionToBeReceivedBy === this || (!card.productionToBeReceivedBy && card.controller.equals(this)) : card.controller.equals(this)) {
                let partialProduction = Number(card.production);
                if(card instanceof LocationCardClass) {
                    partialProduction = Number(card.receiveProduction(this));
                }
                return memo + partialProduction;
            }
            return memo;
        }, 0);

        return production;
    }

    determineUpkeep(selectedCards: DrawCard[] = []) {
        const upkeepCards = this.game.findCardsInPlay(card => card.controller.equals(this) &&
            Number(card.upkeep) > 0 && !selectedCards.includes(card));
        const upkeep = upkeepCards.reduce((memo, card) => {
            return memo + Number(card.upkeep);
        }, 0);

        return upkeep;
    }

    payUpkeep(upkeep: number | null = null) {
        if(upkeep === null || upkeep === undefined) {
            upkeep = this.determineUpkeep();
        }
        this.upkeepPaid = true;
        this.ghostrock -= upkeep;
    }

    spendGhostRock(amount: number) {
        this.game.spendGhostRock({ amount: amount, player: this });
    }

    resetForRound() {
        this.upkeepPaid = false;
        this.passTurn = false;
        this.currentCheck = false;
        this.cardsInPlay.forEach(card => card.resetForRound());
        if(this.resetTimerAtEndOfRound) {
            this.noTimer = false;
        }
    }

    getHandRank(): import('./types/poker.js').HandRank | undefined {
        return this.handResult?.getHandRank();
    }

    getTotalRank() {
        const totalRank = Number(this.requireHandRank().rank) + Number(this.requireHandRank().jokerMod) + this.rankModifier;
        if(totalRank < 1) {
            return 1;
        }
        if(totalRank > 11) {
            return 11;
        }
        return totalRank;
    }

    modifyRank(amount: number, context?: {source?: unknown} | null, applying = true, fromEffect = false) {
        if(applying && this.cannotModifyHandRanks(context)) {
            if(!fromEffect) {
                let modifyText = '{0}\'s rank could not be modified';
                if(context) {
                    modifyText += ' by {1}';
                }
                this.game.addMessage(modifyText, this, context?.source);
            }
            return false;
        }

        this.rankModifier += amount;
        if(fromEffect) {
            this.persistentRankModifier += amount;
        }
        this.game.raiseEvent('onHandRankModified', { player: this, amount: amount});
        return true;
    }

    modifyPosseBonus(amount: number, type = 'stud') {
        if(this.game.shootout) {
            const playerPosse = this.game.shootout.getPosseByPlayer(this);
            if(playerPosse) {
                if(type === 'stud') {
                    playerPosse.studBonus += amount;
                }
                if(type === 'draw') {
                    playerPosse.drawBonus += amount;
                }
            }
        }
    }

    modifyPosseShooterBonus(amount: number) {
        if(this.game.shootout) {
            const playerPosse = this.game.shootout.getPosseByPlayer(this);
            if(playerPosse) {
                playerPosse.shooterBonus += amount;
            }
        }
    }

    addCasualties(number: number) {
        this.casualties += number;
    }

    coverCasualties(number: number) {
        this.casualties -= number;
        if(this.casualties < 0) {
            this.casualties = 0;
        }
    }

    leftmostLocation() {
        const sorted = this.locations.filter(location => location.order != null).sort((a, b) => Number(a.order) - Number(b.order));
        return sorted.shift();
    }

    rightmostLocation() {
        const sorted = this.locations.filter(location => location.order != null).sort((a, b) => Number(a.order) - Number(b.order));
        return sorted.pop();
    }

    addDeedToStreet(card: import('./deedcard.js'), params: CorePutIntoPlayOptions, target: string, costText: string) {
        const onPlay = () => {
            if(params.playingType === PlayingTypes.Shoppin) {
                const where = card.hasKeyword('Out of Town') ? 'at out of town location' : 'on their street';
                this.game.addMessage('{0} does Shoppin\' to build {1} {2}{3}', this, card, where, costText);
            } else if(this.game.currentPhase !== 'setup') {
                this.game.addMessage('{0} brings into play deed {1}{2}', this, card, costText);
            }
            this.moveCard(card, 'play area');
            this.entersPlay(card, params);
        };
        if(card.hasKeyword('Out of Town')) {
            this.locations.push(new Location.GameLocation<DudeCard, Game, import('./locationcard.js')>(this.game, card, null, null));
        } else if(/left/.test(target)) {
            this.addDeedToLeft(card);
        } else if(/right/.test(target)) {
            this.addDeedToRight(card);
        } else {
            this.game.queueStep(new DeedStreetSidePrompt(this.game, this, card, onPlay, () => {
                this.game.addMessage('{0} cancelled a building prompt.', this);
                this.game.addAlert('warning', 'Cancelling building does not reset turn order; ensure current acting player is correct.');
            }));
            return;
        }
        onPlay();
    }

    addDeedToLeft(card: import('./deedcard.js')) {
        const leftDeed = this.leftmostLocation();
        if(!leftDeed || leftDeed.order == null) {
            throw new TypeError('Home must be on the street');
        }
        const newLocation = new Location.GameLocation<DudeCard, Game, import('./locationcard.js')>(this.game, card, leftDeed, leftDeed.order - 1);
        this.locations.push(newLocation);
    }

    addDeedToRight(card: import('./deedcard.js')) {
        const rightDeed = this.rightmostLocation();
        if(!rightDeed || rightDeed.order == null) {
            throw new TypeError('Home must be on the street');
        }
        const newLocation = new Location.GameLocation<DudeCard, Game, import('./locationcard.js')>(this.game, card, rightDeed, rightDeed.order + 1);
        this.locations.push(newLocation);
    }

    removeDeedFromPlay(card: DrawCard, dudeAction: (dude: DudeCard) => unknown) {
        const gameLocation = card.getGameLocation();
        if(!gameLocation) {
            return;
        }
        gameLocation.getDudes().forEach(dude => dudeAction(dude));
        gameLocation.adjacencyMap.forEach((value, key) => {
            const gl = key === TownSquareUUID ? this.game.townsquare : this.findLocation(key);
            if(gl && gl.adjacencyMap.has(gameLocation.uuid)) {
                gl.adjacencyMap.delete(gameLocation.uuid);
            }
        });
        this.game.queueSimpleStep(() => {
            let outOfTownLocations = this.locations.filter(loc => loc.isOutOfTown());
            this.locations = this.locations.filter(loc => loc !== gameLocation && !loc.isOutOfTown());
            if(!card.isOutOfTown()) {
                const orderedLocations = this.locations.sort((a, b) => {
                    return Number(a.order) - Number(b.order);
                });
                let rightOrder = 0;
                for(let i = 0; i < orderedLocations.length; i++) {
                    if(orderedLocations[i].order === 0) {
                        let leftOrder = 0;
                        rightOrder = 1;
                        for(let j = i - 1; j >= 0; j--) {
                            leftOrder -= 1;
                            orderedLocations[j].order = leftOrder;
                        }
                    }
                    if(i < (orderedLocations.length - 1)) {
                        const gap = Math.abs(Number(orderedLocations[i].order) - Number(orderedLocations[i + 1].order));
                        if(gap > 1) {
                            orderedLocations[i].addAdjacency(orderedLocations[i + 1], 'game');
                        }
                        if(rightOrder > 0) {
                            orderedLocations[i].order = rightOrder;
                            rightOrder += 1;
                        }
                    }
                }
            } else {
                outOfTownLocations = outOfTownLocations.filter(ootLoc => ootLoc !== gameLocation);
            }
            this.locations = this.locations.concat(outOfTownLocations);
        });
    }

    inPlayLocation(target: string) {
        if(UUID.test(target) || target === TownSquareUUID || /street/.test(target)) {
            return true;
        }
    }

    aceCard(card: DrawCard, options?: ActionOptions, context?: EngineFrame | null) {
        this.aceCards([card], () => true, options, context);
    }

    aceCards(cards: DrawCard[], callback: CardCallback = () => true, options?: ActionOptions, context?: EngineFrame | null): EventNode {
        const action = GameActions.simultaneously(
            cards.map(card => GameActions.aceCard({
                card,
                options
            }))
        );
        const event = this.game.resolveGameAction(action, this.createContext(context));
        event.thenExecute(() => {
            const cards = (event instanceof SimultaneousEvents ? event.childEvents : []).flatMap(childEvent => {
                const card: unknown = Reflect.get(childEvent, 'card'); return card instanceof DrawCardClass ? [card] : [];
            });
            callback(cards);
        });

        return event;
    }

    discardCard(card: DrawCard, options?: ActionOptions, context?: EngineFrame | null) {
        this.discardCards([card], () => true, options, context);
    }

    /** @param {import('./drawcard.js')[]} cards
     * @param {(cards: import('./drawcard.js')[]) => unknown} [callback]
     * @param {import('./types/gameActions.js').ActionOptions} [options]
     * @param {object} [context] */
    discardCards(cards: DrawCard[], callback: CardCallback = () => true, options?: ActionOptions, context?: EngineFrame | null): EventNode {
        const action = GameActions.simultaneously(
            cards.map(card => GameActions.discardCard({
                card,
                originalLocation: cards[0]?.location,
                options
            }))
        );
        const event = this.game.resolveGameAction(action, this.createContext(context));
        event.thenExecute(() => {
            const cards = (event instanceof SimultaneousEvents ? event.childEvents : []).flatMap(childEvent => {
                const card: unknown = Reflect.get(childEvent, 'card'); return card instanceof DrawCardClass ? [card] : [];
            });
            callback(cards);
        });

        return event;
    }

    drawDeckAction(amount: number, cardCallback: (card: DrawCard) => unknown) {
        let remainder = 0;
        const actualAmount = this.getNumCardsToDraw(amount);
        let cards = this.drawDeck.slice(0, actualAmount);
        if(actualAmount < amount) {
            remainder = amount - actualAmount;
        }

        for(const card of cards) {
            cardCallback(card);
        }

        if(remainder > 0) {
            this.shuffleDiscardToDrawDeck();
            const remainingCards = this.drawDeck.slice(0, remainder);
            for(const card of remainingCards) {
                cardCallback(card);
            }
            cards = [...new Set(cards.concat(remainingCards))];
        }

        return cards;
    }

    handlePulledCard(card: DrawCard) {
        if(!card) {
            return;
        }
        this.game.raiseEvent('onPulledCardHandled', { player: this, card }, event => {
            if(event.card.getType() === 'joker' && !HereticJokerCodes.some(code => code === event.card.code)) {
                event.player.aceCard(event.card);
            } else {
                event.player.moveCard(event.card, 'discard pile', { isPull: true });
            }
        });
    }

    handleTaoTechniques(technique: DrawCard, kfDude: DudeCard | null | undefined, isSuccessful: boolean | null | undefined) {
        if(!(technique instanceof TechniqueCardClass) || !kfDude) {
            return;
        }
        const eventHandler = () => {
            technique.comboTarget = undefined;
            if(technique.location === 'being played' || technique.parent === kfDude) {
                technique.owner.moveCard(technique, technique.actionPlacementLocation);
            }
        };
        this.attach(technique, kfDude, 'technique', () => {
            if(!isSuccessful) {
                this.bootCard(technique);
            }
        });
        if(this.game.shootout) {
            this.game.once('onPlayWindowClosed', eventHandler);
            this.game.once('onShootoutPhaseFinished', () => {
                eventHandler();
                this.game.removeListener('onPlayWindowClosed', eventHandler);
            });
        } else {
            this.game.once('onPhaseEnded', eventHandler);
        }
    }

    // If no callback is passed, pulled card is returned, but if it is joker the
    // value selection if needed has to be handled by the caller.
    // The pulled card has to be taken care of manually afterwards.
    pull(callback?: (card: DrawCard, value: NumericStat, suit: string) => unknown, addMessage: boolean = false, props: StoredPullProperties = {}) {
        if(this.drawDeck.length === 0) {
            this.shuffleDiscardToDrawDeck();
        }
        if(this.drawDeck.length === 0) {
            this.game.addAlert('danger', '{0} cannot pull because their deck and discard are empty', this);
            return null;
        }
        const pulledCard = this.drawDeck[0];
        this.moveCard(pulledCard, 'being played');
        if(addMessage) {
            this.game.addMessage('{0} pulled {1}of{2}({3} )', this, pulledCard.getValueText(), pulledCard.suit, pulledCard);
        }
        const pullContext = props.context;
        if(pullContext && pullContext.ability) {
            this.game.onceConditional('onCardAbilityResolved', { condition: event => event.ability === pullContext.ability },
                () => {
                    if(!pullContext.pull || !pullContext.pull.doNotHandlePulledCard) {
                        this.handlePulledCard(pulledCard);
                    }
                });
        }
        this.game.raiseEvent('onCardPulled', { card: pulledCard, value: pulledCard.value, suit: pulledCard.suit, props }, event => {
            if(callback) {
                if(event.card.getType() === 'joker' && (!event.value || !event.suit)) {
                    this.game.queueStep(new JokerPrompt(this.game, event.card, callback, event.value));
                } else {
                    callback(event.card, event.value, event.suit);
                }
            }
        });
        return pulledCard;
    }

    handlePull<Context extends PullContext>(properties: PullProperties<Context>, context: Context): void;
    handlePull(properties: PullProperties, context?: undefined): void;
    handlePull(properties: StoredPullProperties, context?: PullContext): void {
        this.doHandlePull(properties, context);
    }

    doHandlePull(properties: StoredPullProperties, context?: PullContext) {
        const props = {
            successCondition: properties.successCondition || (() => true),
            successHandler: properties.successHandler || (() => true),
            failHandler: properties.failHandler || (() => true),
            pullingDude: properties.pullingDude,
            pullBonus: properties.pullBonus || 0,
            difficulty: properties.difficulty,
            source: properties.source,
            player: this,
            chatCommandDiff: properties.chatCommandDiff,
            context
        };
        this.pull((pulledCard, pulledValue, pulledSuit) => {
            const totalPullValue = Number(pulledValue) + props.pullBonus;
            if(context) {
                context.totalPullValue = totalPullValue;
            }
            if(props.successCondition(totalPullValue)) {
                this.game.addMessage('{0}\'s pull checked against {1} succeeded (total pull value = {2})',
                    this, props.source ? props.source : props.chatCommandDiff, totalPullValue);
                this.game.raiseEvent('onPullSuccess', Object.assign(props, { pulledValue, pulledSuit, pulledCard }), event => {
                    const isAbility = context !== undefined;
                    const pullInfo = {
                        pulledValue: event.pulledValue,
                        pulledSuit: event.pulledSuit,
                        pulledCard: event.pulledCard,
                        pullBonus: event.pullBonus
                    };
                    if(context) {
                        context.pull = pullInfo;
                    } else {
                        context = { player: this, source: event.source, pull: pullInfo};
                    }
                    Reflect.apply(event.successHandler, event, [context]);
                    if(!isAbility) {
                        event.pulledCard.owner.handlePulledCard(event.pulledCard);
                    }
                });
            } else {
                this.game.addMessage('{0}\'s pull checked against {1} failed (total pull value = {2})',
                    this, props.source ? props.source : props.chatCommandDiff, totalPullValue);
                this.game.raiseEvent('onPullFail', Object.assign(props, { pulledValue, pulledSuit, pulledCard }), event => {
                    const isAbility = !!context;
                    const pullInfo = {
                        pulledValue: event.pulledValue,
                        pulledSuit: event.pulledSuit,
                        pulledCard: event.pulledCard,
                        pullBonus: event.pullBonus
                    };
                    if(context) {
                        context.pull = pullInfo;
                    } else {
                        context = { player: this, source: event.source, pull: pullInfo};
                    }
                    Reflect.apply(event.failHandler, event, [context]);
                    if(!isAbility) {
                        event.pulledCard.owner.handlePulledCard(event.pulledCard);
                    }
                });
            }
        }, true, props);
    }

    pullForSkill<Context extends PullContext>(difficulty: NumericStat, skillName: string | undefined, properties: PullProperties<Context>, context: Context): void;
    pullForSkill(difficulty: NumericStat, skillName: string | undefined, properties: PullProperties, context?: undefined): void;
    pullForSkill(difficulty: NumericStat, skillName: string | undefined, properties: StoredPullProperties, context?: PullContext): void {
        if(!properties.pullingDude) {
            throw new TypeError('A skill pull requires a dude');
        }
        const skillRating = properties.pullingDude.getSkillRating(skillName || '');
        const checkBonus = properties.pullingDude.getSkillCheckBonus(skillName || '');
        this.game.raiseEvent('onPullForSkill', {
            player: this, difficulty, skillRating, checkBonus, properties
        }, event => {
            const props = Object.assign(properties, {
                successCondition: (pulledValue: number) => pulledValue >= Number(event.difficulty),
                pullBonus: Number(event.skillRating) + Number(event.checkBonus),
                difficulty
            });
            this.doHandlePull(props, context);
        });
    }

    pullForKungFu<Context extends PullContext>(difficulty: NumericStat, properties: PullProperties<Context>, context: Context): void;
    pullForKungFu(difficulty: NumericStat, properties: PullProperties, context?: undefined): void;
    pullForKungFu(difficulty: NumericStat, properties: StoredPullProperties, context?: PullContext): void {
        const props = Object.assign(properties, {
            successCondition: (pulledValue: number) => pulledValue <= Number(difficulty),
            pullBonus: 0,
            difficulty
        });
        this.doHandlePull(props, context);
    }

    returnCardToHand(card: DrawCard, context?: EngineFrame | null): EventNode {
        return this.game.resolveGameAction(GameActions.returnCardToHand({ card }), this.createContext(context));
    }

    removeCardFromGame(card: DrawCard) {
        return this.game.resolveGameAction(RemoveFromGame, { card, player: this });
    }

    moveCardToTopOfDeck(card: DrawCard) {
        this.game.applyGameAction('moveToTopOfDeck', card, card => {
            this.game.raiseEvent('onCardReturnedToDeck', { player: this, card: card, cardStateWhenMoved: undefined as ReturnType<DrawCard['createSnapshot']> | undefined }, event => {
                event.cardStateWhenMoved = card.createSnapshot();
                this.moveCard(card, 'draw deck', {});
            });
        });
    }

    moveCardToBottomOfDeck(card: DrawCard) {
        this.game.applyGameAction('moveToBottomOfDeck', card, card => {
            this.game.raiseEvent('onCardReturnedToDeck', { player: this, card: card, cardStateWhenMoved: undefined as ReturnType<DrawCard['createSnapshot']> | undefined }, event => {
                event.cardStateWhenMoved = card.createSnapshot();
                this.moveCard(card, 'draw deck', { bottom: true });
            });
        });
    }

    shuffleCardIntoDeck(card: DrawCard) {
        this.game.applyGameAction('shuffleIntoDeck', card, card => {
            this.moveCard(card, 'draw deck', {}, () => {
                this.shuffleDrawDeck();
            });
        });
    }

    getTotalControl() {
        const controlCards = this.game.findCardsInPlay(card => card.control > 0 && card.controller.equals(this));
        const control = controlCards.reduce((memo, card) => {
            return memo + card.control;
        }, this.control);

        const square = this.game.townsquare.locationCard;
        return control + (square.controller.equals(this) ? square.control : 0);
    }

    getTotalInfluence() {
        const influenceCards = this.game.findCardsInPlay(card => card.getType() === 'dude' && Number(card.influence) > 0 && card.controller.equals(this));
        const infByLocation: Record<string, number> = {};
        const influence = influenceCards.reduce((memo, card) => {
            if(isNaN(infByLocation[card.gamelocation])) {
                infByLocation[card.gamelocation] = 0;
            }
            if(infByLocation[card.gamelocation] + Number(card.influence) > this.maxInfByLocation) {
                const diff = this.maxInfByLocation - infByLocation[card.gamelocation];
                infByLocation[card.gamelocation] = this.maxInfByLocation;
                return memo + diff;
            }
            infByLocation[card.gamelocation] += Number(card.influence);
            return memo + Number(card.influence);
        }, 0);

        return influence;
    }

    isInCheck() {
        if(this.game.getNumberOfPlayers() <= 1) {
            return false;
        }
        const opponent = this.getOpponent();
        if(!(opponent instanceof Player)) {
            return false;
        }
        this.currentCheck = this.getTotalInfluence() < opponent.getTotalControl();
        return this.currentCheck;
    }

    removeAttachment(attachment: DrawCard) {
        attachment.isBeingRemoved = true;
        attachment.owner.moveCard(attachment, 'discard pile', {}, () => {
            attachment.isBeingRemoved = false;
        });
    }

    selectDeck(deck: EngineDeckData & {selected?: boolean; name?: string}) {
        this.deck.selected = false;
        this.deck = deck;
        this.deck.selected = true;
    }

    findLocation(locationUuid: string): Location.GameLocation<DudeCard, Game, import('./locationcard.js')> | undefined {
        return this.locations.find(location => location.uuid === locationUuid);
    }

    getDudesAtLocation(locationUuid: string, condition: (card: DudeCard) => unknown = () => true) {
        return this.cardsInPlay.filter(card => card instanceof DudeClass &&
            card.gamelocation === locationUuid &&
            condition(card));
    }

    createContext(context?: EngineFrame | null) {
        return context || {
            game: this.game,
            player: this
        };
    }

    moveDude(dude: DudeCard, targetLocationUuid: string, params: MovementOptions<EngineFrame> = {}) {
        const options = {
            isCardEffect: params.isCardEffect || params.isCardEffect === false ? params.isCardEffect : true,
            moveType: params.moveType || 'default',
            needToBoot: params.needToBoot || params.needToBoot === false ? params.needToBoot : null as boolean | null | undefined,
            allowBooted: !!params.allowBooted,
            markActionAsTaken: !!params.markActionAsTaken,
            context: params.context,
            reason: params.reason || 'default'
        };
        const origin = this.game.findLocation(dude.gamelocation);
        const destination = this.game.findLocation(targetLocationUuid);
        const moveTypeText = options.moveType === 'toHome' ? 'sends {1} home' : 'moves {1} to {2}';
        let moveMessage = '{0} ' + moveTypeText + ' without booting';
        if(!origin || !destination) {
            return;
        }
        if(origin.uuid === destination.uuid) {
            if(options.needToBoot) {
                this.bootCard(dude);
                if(!options.isCardEffect) {
                    this.game.addMessage('{0} boots {1} without moving', this, dude);
                }
            }
            return;
        }

        const reqToMove = dude.requirementsToMove(origin, destination, options);
        if(!reqToMove.canMove) {
            return;
        }
        options.needToBoot = reqToMove.needToBoot;

        if(options.needToBoot) {
            this.bootCard(dude);
            moveMessage = options.moveType === 'toHome' ? '{0} sends {1} home booted' : '{0} boots {1} to move them to {2}';
        }

        dude.moveToLocation(destination.uuid, options);
        if(!options.isCardEffect && !dude.isToken() && options.reason !== 'callout_reject') {
            moveMessage += options.reason === 'fleeing' ? ' (fleeing)' : '';
            this.game.addMessage(moveMessage, this, dude, destination.locationCard);
        }
        if(options.markActionAsTaken) {
            const context = Object.assign({player: this}, options.context);
            context.ability = context.ability || { title: 'move '};
            this.game.markActionAsTaken(context);
        }
    }

    moveCardWithContext(card: DrawCard, targetLocation: CardLocation | undefined, context: EngineFrame | null | undefined, showMessage = false) {
        if(card.location === 'discard pile' && this.cardsCannotLeaveDiscard(context)) {
            if(showMessage) {
                this.game.addMessage('{0} cannot put {1} into their hand because cards cannot leave discard pile', this, card);
            }
            return false;
        }
        this.moveCard(card, targetLocation, {}, null);
        return true;
    }

    moveCard(card: DrawCard, targetLocation: CardLocation | null | undefined, options: MoveCardOptions = {}, callback?: ((card: DrawCard) => unknown) | null) {
        if(!targetLocation) {
            return;
        }
        if(card.isToken()) {
            if(card.location === 'out of game') {
                return;
            }
            if(targetLocation !== 'play area') {
                targetLocation = 'out of game';
            }
        }
        this.removeCardFromPile(card);
        const targetPile = this.getSourceList(targetLocation);

        options = Object.assign({ bottom: false, isDupe: false, raiseEvents: true }, options);

        if(!targetPile) {
            return;
        }
        if(targetPile.includes(card) && card.location !== 'play area') {
            return;
        }

        const params = {
            player: this,
            card: card,
            targetLocation,
            originalGameLocation: card.gamelocation
        };

        if(card.location === 'play area') {
            if(card.owner !== this) {
                card.owner.moveCard(card, targetLocation, options, callback);
                return;
            }

            if(targetLocation !== 'play area') {
                const cardLeavePlay = () => {
                    card.leavesPlay();
                    card.moveTo(targetLocation, options.raiseEvents);
                };

                if(options.raiseEvents) {
                    this.game.raiseEvent('onCardLeftPlay', params, () => {
                        cardLeavePlay();
                        if(callback) {
                            callback(card);
                        }
                    });
                } else {
                    cardLeavePlay();
                }
            }
        }

        if(card.location === 'hand' && options.raiseEvents) {
            this.game.raiseEvent('onCardLeftHand', { player: this, card: card });
        }

        if(card.location !== 'play area') {
            card.moveTo(targetLocation, options.raiseEvents);
        }

        if(['draw deck', 'discard pile', 'being played'].includes(targetLocation) && !options.bottom) {
            targetPile.unshift(card);
        } else {
            targetPile.push(card);
        }

        if(targetLocation === 'hand' && options.raiseEvents) {
            this.game.raiseEvent('onCardEntersHand', { player: this, card: card });
        }

        if(targetLocation === 'draw hand' && options.raiseEvents) {
            this.game.raiseEvent('onCardEntersDrawHand', { player: this, card: card });
        }

        if(['dead pile', 'discard pile'].includes(targetLocation) && options.raiseEvents) {
            this.game.raiseEvent('onCardPlaced', { card: card, location: targetLocation, player: this });
        }
        if(callback) {
            callback(card);
        }
    }

    bootCard(card: DrawCard, context?: EngineFrame | null): EventNode {
        return this.game.resolveGameAction(GameActions.bootCard({ card }), this.createContext(context));
    }

    bootCards(cards: DrawCard[], context?: EngineFrame, callback: CardCallback = () => true): EventNode {
        const action = GameActions.simultaneously(
            cards.map(card => GameActions.bootCard({ card }))
        );
        const event = this.game.resolveGameAction(action, this.createContext(context));
        event.thenExecute(() => {
            const cards = (event instanceof SimultaneousEvents ? event.childEvents : []).flatMap(childEvent => {
                const card: unknown = Reflect.get(childEvent, 'card'); return card instanceof DrawCardClass ? [card] : [];
            });
            callback(cards);
        });

        return event;
    }

    unbootCard(card: DrawCard, options: ActionOptions = {}, context?: EngineFrame): EventNode {
        return this.game.resolveGameAction(GameActions.unbootCard({ card, force: options.force }), context);
    }

    placeCardInPile({ card, location, bottom = false }: {card: DrawCard; location: CardLocation; bottom?: boolean}) {
        this.removeCardFromPile(card);

        const targetPile = this.getSourceList(location);

        if(!targetPile) {
            return;
        }

        card.moveTo(location);

        if(location === 'draw deck' && !bottom) {
            targetPile.unshift(card);
        } else {
            targetPile.push(card);
        }
    }

    removeCardFromPile(card: DrawCard) {
        if(!card.controller.equals(this)) {
            card.controller.removeCardFromPile(card);
            this.game.takeControl(card.owner, card, () => card.controller.removeCardFromPile(card));
            return;
        }

        const originalLocation = card.location;
        let originalPile = this.getSourceList(originalLocation);

        if(originalPile && originalLocation) {
            originalPile = this.removeCardByUuid(originalPile, card.uuid);
            this.updateSourceList(originalLocation, originalPile.filter(c => c.uuid !== card.uuid));
        }
    }

    decideCallout(caller: DudeCard, callee: DudeCard) {
        this.game.promptWithMenu(this, caller, {
            activePrompt: {
                menuTitle: 'There has been a Call Out!',
                controls: [{ source: caller.getShortSummary(), targets: [callee.getShortSummary()], type: 'targeting'}],
                buttons: [
                    { text: 'Accept Callout', method: 'acceptCallout', arg: callee.uuid },
                    { text: 'Refuse Callout', method: 'rejectCallout', arg: callee.uuid }
                ]
            },
            waitingPromptTitle: 'Waiting for opponent to decide if they run or fight'
        });
    }

    braggingRightsScore(): 0 | import('../types/protocol.js').SoloScore {
        const opponent = this.getOpponent();
        if(this.game.getNumberOfPlayers() < 2 || !(opponent instanceof Player)) {
            return 0;
        }
        // Printed X costs retain JavaScript's historical string concatenation.
        const add = (left: number | string, right: number | string): number | string =>
            typeof left === 'string' || typeof right === 'string' ? String(left) + String(right) : left + right;
        const totalCost = this.cardsInPlay.reduce<number | string>((total, card) => add(total, card.cost || 0), 0);
        const ghostRock = Math.floor(this.ghostrock / 2);
        const aboveCP = Math.max(0, this.getTotalControl() - opponent.getTotalInfluence());
        const aboveInf = Math.max(0, this.getTotalInfluence() - opponent.getTotalControl());
        const oppDead = opponent.deadPile.filter(card => card.getType() === 'dude').length * 2;
        const myDead = this.deadPile.filter(card => card.getType() === 'dude').length * -4;
        const numOfDays = Number(this.game.round) * -5;
        const increments = [ghostRock, ...(aboveCP > 0 ? [aboveCP] : []), ...(aboveInf > 0 ? [aboveInf] : []), oppDead, myDead, numOfDays];
        const finalScore = increments.reduce<number | string>(add, add(0, totalCost));
        return {totalCost, ghostRock, ...(aboveCP > 0 ? {aboveCP} : {}), ...(aboveInf > 0 ? {aboveInf} : {}), oppDead, myDead, numOfDays, finalScore};
    }

    get selectedCards() {
        return this.promptState.selectedCards;
    }

    set selectedCards(cards: CardTarget[] | undefined) {
        this.promptState.setSelectedCards(cards);
    }

    setSelectedCards(cards: CardTarget[] | undefined) {
        this.promptState.setSelectedCards(cards);
    }

    clearSelectedCards() {
        this.promptState.clearSelectedCards();
    }

    getSelectableCards() {
        return this.promptState.selectableCards;
    }

    setSelectableCards(cards: CardTarget[]) {
        this.promptState.setSelectableCards(cards);
    }

    clearSelectableCards() {
        this.promptState.clearSelectableCards();
    }

    getSummaryForCardList(list: DrawCard[], activePlayer: Viewer) {
        const summaryList = list.map(card => {
            const summary = card.getSummary(activePlayer);
            return summary;
        });

        return summaryList;
    }

    getCardSelectionState(card?: CardTarget) {
        return card ? this.promptState.getCardSelectionState(card) : {};
    }

    currentPrompt() {
        return this.promptState.getState();
    }

    setPrompt(prompt: PromptData<unknown>) {
        // The UI receives card objects through a common prompt capability; validate that serialization boundary.
        for(const button of prompt.buttons || []) {
            const card = button.card;
            if(card && (typeof card !== 'object' || !('getShortSummary' in card) || typeof card.getShortSummary !== 'function' || !('uuid' in card))) {
                throw new TypeError('Prompt card must provide a summary and identity');
            }
        }
        this.promptState.setPrompt(prompt as PromptData<CardTarget>);
    }

    cancelPrompt() {
        this.promptState.cancelPrompt();
    }

    /** @returns {'player'} */
    getGameElementType(): 'player' {
        return 'player';
    }

    getStats(..._unused: unknown[]) {
        return {
            ghostrock: this.ghostrock,
            influence: this.getTotalInfluence(),
            control: this.getTotalControl()
        };
    }

    disableTimerForRound() {
        this.noTimer = true;
        this.resetTimerAtEndOfRound = true;
    }

    isTimerEnabled() {
        return !this.noTimer && this.timerSettings.windowTimer !== 0;
    }

    cannotModifyHandRanks(context: unknown = {}) {
        return this.options.contains('cannotModifyHandRanks', context);
    }

    cannotIncreaseCasualties(context: unknown = {}) {
        return this.options.contains('cannotIncreaseCasualties', context);
    }

    cannotDecreaseCasualties(context: unknown = {}) {
        return this.options.contains('cannotDecreaseCasualties', context);
    }

    cardsCannotLeaveDiscard(context: unknown = {}) {
        return this.options.contains('cardsCannotLeaveDiscard', context);
    }

    dudesCannotFlee() {
        return this.options.contains('dudesCannotFlee');
    }

    bulletBonusesAreSwitched() {
        return this.options.contains('bulletBonusesSwitched');
    }

    onlyShooterContributes() {
        return this.options.contains('onlyShooterContributes');
    }

    otherDudesCannotJoin() {
        return this.options.contains('otherDudesCannotJoin');
    }

    discardAllDuringNightfall() {
        return this.options.contains('discardAllDuringNightfall');
    }

    getState(activePlayer: Viewer) {
        const isActivePlayer = activePlayer === this;
        const promptState = isActivePlayer ? this.promptState.getState() : {};
        const locationsState = this.locations.map(location => {
            return {
                uuid: location.uuid,
                order: location.order
            };
        });
        const effects = this.game.effectEngine.getAppliedEffectsOnTarget(this)
            .filter(effect => effect.effect && effect.effect.title).map(effect => effect.getSummary());

        const state = {
            cardPiles: {
                cardsInPlay: this.getSummaryForCardList(this.cardsInPlay, activePlayer),
                deadPile: this.getSummaryForCardList(this.deadPile, activePlayer).reverse(),
                discardPile: this.getSummaryForCardList(this.discardPile, activePlayer),
                drawDeck: this.getSummaryForCardList(this.drawDeck, activePlayer),
                hand: this.getSummaryForCardList(this.hand, activePlayer),
                drawHand: this.getSummaryForCardList(this.drawHand, activePlayer),
                beingPlayed: this.getSummaryForCardList(this.beingPlayed, activePlayer)
            },
            classType: 'player',
            effects: effects,
            inCheck: this.currentCheck,
            disconnected: !!this.disconnectedAt,
            outfit: this.requireOutfit().getSummary(activePlayer),
            firstPlayer: this.firstPlayer,
            handRank: this.getHandRank()?.rank,
            legend: this.legend ? this.legend.getSummary(activePlayer) : null,
            locations: locationsState,
            id: this.id,
            left: this.left,
            numDrawCards: this.drawDeck.length,
            name: this.name,
            phase: this.game.currentPhase,
            stats: this.getStats(isActivePlayer),
            timerSettings: this.timerSettings,
            totalControl: this.getTotalControl(),
            totalInfluence: this.getTotalInfluence(),
            user: {
                username: this.user.username,
                isAutomaton: this.name === this.game.automaton?.name
            }
        };

        return Object.assign(state, promptState);
    }
}

export = Player;
