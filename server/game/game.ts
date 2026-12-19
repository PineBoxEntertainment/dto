import type {GameEventPayloads, GameEventName, GameEmittedEvent} from './types/gameEvents.js';
import type {EngineTargets} from './types/core.js';
import BaseAbilityClass = require('./baseability.js');
import TriggeredAbilityClass = require('./triggeredability.js');
import type {WindowAbility} from './types/abilityWindows.js';
import type DrawCard = require('./drawcard.js');
import DudeCard = require('./dudecard.js');
import type TownsquareCard = require('./townsquarecard.js');
import type {EngineDeckData} from './types/physicalCards.js';
import type {EngineUser, CoreGameDetails, CoreGameOptions, EngineFrame, CardCallback, CoreWindow, BeforeHandler, CoreRouter} from './types/core.js';
import type {ActionOptions} from './types/gameActions.js';
import type {EffectProperties, EffectTarget, ManagedEffect, EffectPhase, EffectSource} from './types/effects.js';
import type {EventNode, EventHandler} from './types/events.js';
import type {CardSelectionProperties, MenuPromptProperties} from './types/prompts.js';
import type {GhostRockSpend, GhostRockPayment} from './types/ghostRock.js';
import type {QueuedStep} from './types/pipeline.js';
import type {CardData, PackData, RestrictedListData, EventData} from '../types/cards.js';
type CardTarget = DrawCard | TownsquareCard;
type Viewer = Player | Spectator<EngineUser> | import('./anonymousspectator.js');
function isPlayerParticipant(player: Player | Spectator<EngineUser>): player is Player {
    return !player.isSpectator();
}
import EventEmitter = require('events');
import moment = require('moment');
import _ = require('lodash');

import AttachmentValidityCheck = require('./AttachmentValidityCheck.js');
import ChatCommands = require('./chatcommands.js');
import GameChat = require('./gamechat.js');
import EffectEngine = require('./effectengine.js');
import Effect = require('./effect.js');
import Player = require('./player.js');
import Spectator = require('./spectator.js');
import AnonymousSpectator = require('./anonymousspectator.js');
import GamePipeline = require('./gamepipeline.js');
import Phases = require('./gamesteps/Phases.js');
import SimpleStep = require('./gamesteps/simplestep.js');
import ChoosePlayerPrompt = require('./gamesteps/ChoosePlayerPrompt');
import CardNamePrompt = require('./gamesteps/CardNamePrompt');
import DeckSearchPrompt = require('./gamesteps/DeckSearchPrompt');
import MenuPrompt = require('./gamesteps/menuprompt.js');
import SelectCardPrompt = require('./gamesteps/selectcardprompt.js');
import EventWindow = require('./gamesteps/eventwindow.js');
import AbilityResolver = require('./gamesteps/abilityresolver.js');
import TraitTriggeredAbilityWindow = require('./gamesteps/TraitTriggeredAbilityWindow.js');
import TriggeredAbilityWindow = require('./gamesteps/TriggeredAbilityWindow.js');
import ReactionBeforeWindow = require('./gamesteps/ReactionBeforeWindow');
import Event = require('./event.js');
import NullEvent = require('./NullEvent');
import AtomicEvent = require('./AtomicEvent.js');
import GroupedCardEvent = require('./GroupedCardEvent.js');
import SimultaneousEvents = require('./SimultaneousEvents');
import ChooseGRSourceAmounts = require('./gamesteps/ChooseGRSourceAmounts.js');
import DropCommand = require('./ServerCommands/DropCommand');
import CardVisibility = require('./cardvisibility.js');
import PlainTextGameChatFormatter = require('./PlainTextGameChatFormatter');
import TimeLimit = require('./timeLimit.js');
import Location = require('./gamelocation.js');
import Shootout = require('./gamesteps/shootout.js');
import ChooseYesNoPrompt = require('./gamesteps/ChooseYesNoPrompt.js');
import SelectLocationPrompt = require('./gamesteps/selectlocationprompt.js');
import AbilityContext = require('./AbilityContext.js');
import ValuePrompt = require('./gamesteps/valueprompt.js');
import PhaseNames = require('./Constants/PhaseNames.js');
import Constants = require('./Constants/index.js');
const {TownSquareUUID} = Constants;
import Automaton = require('./Solo/automaton.js');
import PlayWindow = require('./gamesteps/playwindow.js');
import MathHelper = require('./MathHelper.js');
import NullCard = require('./nullcard.js');
import NullLocation = require('./nulllocation.js');
import PlayingTypes = require('./Constants/PlayingTypes.js');

/** @typedef {import('./gamesteps/shootout')} Shootout */
class Game extends EventEmitter {
    declare event: EventData | undefined;
    declare eventName: string | undefined;
    declare restrictedList: RestrictedListData | undefined;
    declare allCards: DrawCard[];
    declare attachmentValidityCheck: AttachmentValidityCheck;
    declare effectEngine: EffectEngine<Game>;
    declare playersAndSpectators: Record<string, Player | Spectator<EngineUser>>;
    declare playerCards: Record<string, DrawCard[]>;
    declare gameChat: GameChat;
    declare chatCommands: ChatCommands;
    declare pipeline: GamePipeline<Player, DrawCard>;
    declare currentPlayWindow: PlayWindow<DrawCard, Player, Game> | null | undefined;
    declare id: string;
    declare name: string;
    declare allowSpectators: boolean | undefined;
    declare showHand: boolean | undefined;
    declare owner: string;
    declare started: boolean;
    declare playStarted: boolean;
    declare headlineUsed: boolean;
    declare createdAt: Date;
    declare useGameTimeLimit: boolean | undefined;
    declare gameTimeLimit: string | number | undefined;
    declare timeLimit: TimeLimit<this>;
    declare savedGameId: string | undefined;
    declare gameType: string | undefined;
    declare abilityContextStack: EngineFrame[];
    declare abilityWindowStack: CoreWindow[];
    declare beforeEventHandlers: Record<string, BeforeHandler[]>;
    declare password: string | undefined;
    declare cancelPromptUsed: boolean;
    declare shootout: Shootout | null;
    declare cardData: CardData[] | Record<string, CardData>;
    declare packData: PackData[];
    declare restrictedListData: RestrictedListData[];
    declare remainingPhases: Parameters<typeof Phases.createStep>[0][];
    declare skipPhase: Partial<Record<import('./types/effects.js').EffectPhase, boolean>>;
    declare cardVisibility: CardVisibility<import('./drawcard.js'), Player | Spectator<import('../types/user.js').UserDetails> | AnonymousSpectator, Game>;
    declare townsquare: Location.TownSquare<DudeCard, Game>;
    declare automaton: Automaton | undefined;
    declare router: CoreRouter | undefined;
    declare winner: {name: string} | undefined;
    declare finishedAt: Date | undefined;
    declare winReason: string | undefined;
    declare soloScore: number | import('../types/protocol.js').SavedGameDto['soloScore'];
    declare startedAt: Date | undefined;
    declare round: number | undefined;
    declare currentPhase: import('./types/phases.js').PhaseIdentifier | '' | undefined;

    constructor(details: CoreGameDetails, options: CoreGameOptions = {}) {
        super();

        this.event = details.event;
        this.eventName = details.event && details.event.name;
        // restrictedList.cardSet = [ 'new | 'original' ]
        this.restrictedList = details.restrictedList;
        this.allCards = [];
        this.attachmentValidityCheck = new AttachmentValidityCheck(this);
        this.effectEngine = new EffectEngine<Game>(this);
        this.playersAndSpectators = {};
        this.playerCards = {};
        this.gameChat = new GameChat();
        this.chatCommands = new ChatCommands(this);
        this.pipeline = new GamePipeline();
        this.id = details.id;
        this.name = details.name;
        this.allowSpectators = details.allowSpectators;
        this.showHand = details.showHand;
        this.owner = details.owner.username;
        this.started = false;
        this.playStarted = false;
        this.headlineUsed = false;
        this.createdAt = new Date();
        this.useGameTimeLimit = details.useGameTimeLimit;
        this.gameTimeLimit = details.gameTimeLimit;
        this.timeLimit = new TimeLimit(this);
        this.savedGameId = details.savedGameId;
        this.gameType = details.gameType;
        this.abilityContextStack = [];
        this.abilityWindowStack = [];
        this.beforeEventHandlers = {};
        this.password = details.password;
        this.cancelPromptUsed = false;
        /** @type {Shootout | null} */
        this.shootout = null;

        /** @type {import('../types/cards.js').CardData[] | Record<string, import('../types/cards.js').CardData>} */
        this.cardData = options.cardData || [];
        this.packData = options.packData || [];
        this.restrictedListData = this.restrictedList ? [this.restrictedList] : (options.restrictedListData || []);
        this.remainingPhases = [];
        /** @type {Partial<Record<import('./types/effects.js').EffectPhase, boolean>>} */
        this.skipPhase = {};
        /** @type {import('./cardvisibility.js')<import('./drawcard.js'), import('./player.js') | import('./spectator.js') | import('./anonymousspectator.js'), Game>} */
        this.cardVisibility = new CardVisibility(this);

        this.townsquare = new Location.TownSquare(this);

        for(const player of Object.values(details.players || {})) {
            this.playersAndSpectators[player.user.username] = new Player(player.id, player.user, this.owner === player.user.username, this);
        }

        if(this.isSolo()) {
            if(!details.soloPlayer) {
                throw new TypeError('Solo game requires a solo player');
            }
            this.automaton = new Automaton(this, details.soloPlayer.user);
        }

        for(const spectator of Object.values(details.spectators || {})) {
            this.playersAndSpectators[spectator.user.username] = new Spectator(spectator.id, spectator.user);
        }

        this.setMaxListeners(0);

        this.router = options.router;

        this.pushAbilityContext({ resolutionStage: 'framework' });
        this.on('onCardLeftPlay', event => {
            if(event.card.control || event.card.influence) {
                this.checkWinCondition();
            }
        });
    }

    on<Name extends GameEventName>(eventName: Name, listener: (event: GameEmittedEvent<Name>) => unknown): this;
    on<Payload extends object>(eventName: string | symbol, listener: (event: Payload, ...args: unknown[]) => unknown): this;
    on(eventName: string | symbol, listener: (...args: never[]) => unknown): this {
        // Preserve listener identity for removeListener; Node erases event-specific parameters here.
        return super.on(eventName, listener as (...args: unknown[]) => void);
    }

    once<Name extends GameEventName>(eventName: Name, listener: (event: GameEmittedEvent<Name>) => unknown): this;
    once<Payload extends object>(eventName: string | symbol, listener: (event: Payload, ...args: unknown[]) => unknown): this;
    once(eventName: string | symbol, listener: (...args: never[]) => unknown): this {
        return super.once(eventName, listener as (...args: unknown[]) => void);
    }

    isLegacy() {
        return this.restrictedList?.cardSet === 'original';
    }

    isSolo() {
        return this.gameType === 'solo';
    }

    reportError(e: unknown) {
        if(!this.router) {
            throw new TypeError('Game router is not configured');
        }
        this.router.handleError(this, e);
    }

    addMessage(...args: Parameters<GameChat['addMessage']>) {
        this.gameChat.addMessage(...args);
    }

    addAlert(...args: Parameters<GameChat['addAlert']>) {
        this.gameChat.addAlert(...args);
    }

    get messages() {
        return this.gameChat.messages;
    }

    getArrayAsText<Item>(array: Item[], key?: keyof Item) {
        if(array.length === 1) {
            if(key) {
                return array[0][key];
            }
            return array[0];
        }
        let arrayText = '';
        for(let i = 0; i < array.length; i++) {
            let itemText: unknown;
            if(key) {
                itemText = array[i][key];
            } else {
                itemText = array[i];
            }
            if(i === array.length - 1) {
                arrayText += ' and ' + itemText;
            } else if(i === 0) {
                arrayText += itemText;
            } else {
                arrayText += ' ,' + itemText;
            }
        }
        return arrayText;
    }

    getPlainTextLog() {
        const formatter = new PlainTextGameChatFormatter(this.gameChat);
        return formatter.format();
    }

    hasActivePlayer(playerName: string) {
        return this.playersAndSpectators[playerName] && !this.playersAndSpectators[playerName].left;
    }

    /**
     * Returns all players in the game (not Spectators).
     *
     * @param {boolean} includeSoloPlayer - including Automaton for Solo games
     * @returns {Array.<Player>} - array of Players.
     */
    getPlayers(includeSoloPlayer = true): Player[] {
        const humanPlayers = Object.values(this.playersAndSpectators).filter((player): player is Player => !player.isSpectator());
        if(this.automaton && includeSoloPlayer) {
            return humanPlayers.concat([this.automaton]);
        }
        return humanPlayers;
    }

    getNumberOfPlayers() {
        return this.getPlayers().length;
    }

    getPlayerByName(playerName: string): Player | undefined {
        if(this.automaton && this.automaton.name === playerName) {
            return this.automaton;
        }
        const player = this.playersAndSpectators[playerName];

        if(!player || !isPlayerParticipant(player)) {
            return;
        }

        return player;
    }

    getPlayersInFirstPlayerOrder() {
        if(!this.getFirstPlayer() && this.currentPhase === 'setup') {
            const players = this.getPlayers();
            const firstPlayer = players[MathHelper.randomInt(players.length)];
            return this.getPlayersInBoardOrder(player => player === firstPlayer);
        }
        return this.getPlayersInBoardOrder(player => player.firstPlayer);
    }

    getPlayersInBoardOrder(predicate: (player: Player) => unknown) {
        const players = this.getPlayers();
        const index = players.findIndex(predicate);
        if(index === -1) {
            // TODO M2 instead of returning all players, we should pull for low value to determine first player
            return players;
        }

        const beforeMatch = players.slice(0, index);
        const matchAndAfter = players.slice(index);

        return matchAndAfter.concat(beforeMatch);
    }

    getPlayersAndSpectators() {
        return this.playersAndSpectators;
    }

    getSpectators() {
        return Object.values(this.playersAndSpectators).filter(player => player.isSpectator());
    }

    getFirstPlayer() {
        return this.getPlayers().find(p => {
            return p.firstPlayer;
        });
    }

    setFirstPlayer(firstPlayer: Player) {
        for(const player of this.getPlayers()) {
            player.firstPlayer = player.equals(firstPlayer);
        }
        this.raiseEvent('onFirstPlayerDetermined', { player: firstPlayer });
    }

    getOpponents(player: Player): Player[] {
        return this.getPlayers().filter(p => !p.equals(player));
    }

    getOpponentsInFirstPlayerOrder(player: Player): Player[] {
        return this.getPlayersInFirstPlayerOrder().filter(p => !p.equals(player));
    }

    isCardVisible(card: DrawCard, player: Viewer) {
        return this.cardVisibility.isVisible(card, player);
    }

    anyCardsInPlay(predicate: (card: DrawCard) => unknown) {
        return this.allCards.some(card => card.location === 'play area' && predicate(card));
    }

    /** @param {(card: import('./drawcard.js')) => unknown} predicate
     * @returns {import('./drawcard.js')[]} */
    filterCardsInPlay<Card extends DrawCard>(predicate: (card: DrawCard) => card is Card): Card[];
    filterCardsInPlay(predicate: (card: DrawCard) => unknown): DrawCard[];
    filterCardsInPlay(predicate: (card: DrawCard) => unknown) {
        return this.allCards.filter(card => card.location === 'play area' && predicate(card));
    }

    getNumberOfCardsInPlay(predicate: (card: DrawCard) => unknown) {
        return this.allCards.reduce((num, card) => {
            if(card.location === 'play area' && predicate(card)) {
                return num + 1;
            }

            return num;
        }, 0);
    }

    findCardInPlayByUuid(uuid: string) {
        if(!uuid) {
            return;
        }
        for(const player of this.getPlayers()) {
            const foundCard = player.findCardInPlayByUuid(uuid);
            if(foundCard) {
                return foundCard;
            }
        }
    }

    /** @param {(card: import('./drawcard.js')) => unknown} predicate
     * @returns {import('./drawcard.js')[]} */
    findCardsInPlay(predicate: (card: DrawCard) => unknown): DrawCard[] {
        let foundCards: DrawCard[] = [];
        for(const player of this.getPlayers()) {
            const playerCards = player.findCards(player.cardsInPlay, predicate);
            // need to filter out duplicates - can happen if attachment controlled by one player is attached to
            // a card owned by the other player
            foundCards = foundCards.concat((playerCards || []).filter(pCard => !foundCards.includes(pCard)));
        }
        return foundCards;
    }

    findCardsInLocation(locationUuid: string, predicate: (card: DrawCard) => unknown) {
        return this.findCardsInPlay(card => card.gamelocation === locationUuid && predicate(card));
    }

    findLocation(uuid: string): Location.GameLocation<DudeCard, Game, import('./locationcard.js')> | Location.TownSquare<DudeCard, Game> | undefined {
        if(!uuid) {
            return;
        }
        if(uuid === TownSquareUUID) {
            return this.townsquare;
        }
        for(const player of this.getPlayers()) {
            const foundLocation = player.findLocation(uuid);
            if(foundLocation) {
                return foundLocation;
            }
        }
    }

    // use card in condition
    /** @param {(card: import('./drawcard.js') | import('./townsquarecard.js')) => unknown} condition
     * @returns {(import('./types/board.js').AdjacencyLocation | null | undefined)[]} */
    findLocations(condition: (card: CardTarget) => unknown) {
        const foundLocations: CardTarget[] = this.filterCardsInPlay(card => card.isLocationCard() && condition(card));
        if(condition(this.townsquare.locationCard)) {
            foundLocations.push(this.townsquare.locationCard);
        }
        return foundLocations.map(locationCard => locationCard.getGameLocation());
    }

    isTownSquare(locationUuid: string) {
        const gameLocation = this.findLocation(locationUuid);
        return gameLocation ? gameLocation.isTownSquare() : false;
    }

    isOutfit(locationUuid: string) {
        const gameLocation = this.findLocation(locationUuid);
        return gameLocation ? gameLocation.isOutfit() : false;
    }

    isHome(locationUuid: string, player: Player) {
        const gameLocation = this.findLocation(locationUuid);
        return gameLocation ? gameLocation.isHome(player) : false;
    }

    isOpponentsHome(locationUuid: string, player: Player) {
        const gameLocation = this.findLocation(locationUuid);
        return gameLocation ? gameLocation.isOpponentsHome(player) : false;
    }

    /** @param {(dude: import('./dudecard.js')) => unknown} [condition]
     * @returns {import('./dudecard.js')[]} */
    getDudesAtLocation(locationUuid: string, condition?: (card: DudeCard) => unknown) {
        const gameLocation = this.findLocation(locationUuid);
        if(!gameLocation) {
            return [];
        }
        return gameLocation.getDudes(card => !condition || !!condition(card));
    }

    /** @param {(card: import('./dudecard.js')) => unknown} [condition] */
    getDudesInPlay(player?: Player, condition: (card: DudeCard) => unknown = () => true) {
        return this.filterCardsInPlay((card): card is DudeCard =>
            card instanceof DudeCard &&
            (!player || !!player.equals(card.controller)) &&
            !!condition(card)
        );
    }

    addEffect<Target extends EffectTarget, Source extends EffectSource>(source: Source, properties: EffectProperties<Target, Source, Game>): void;
    addEffect(source: EffectSource, properties: import('./types/effects.js').StoredEffectProperties): void;
    addEffect(source: EffectSource, properties: import('./types/effects.js').StoredEffectProperties) {
        this.addSimultaneousEffects([{ source: source, properties: properties }]);
    }

    addSimultaneousEffects(effectProperties: {source: EffectSource; properties: import('./types/effects.js').StoredEffectProperties}[]) {
        const effects = effectProperties.reduce<ManagedEffect[]>((array, effect) => {
            // Match selectors retain subtype callbacks; storage erases only their generic parameters.
            const flattenedProperties = Effect.flattenProperties(effect.properties as EffectProperties<EffectTarget, EffectSource, Game>);
            const effects = flattenedProperties.map(props => new Effect(this, effect.source, props));
            return array.concat(effects);
        }, []);
        this.effectEngine.addSimultaneous(effects);
    }

    outfitCardClicked(playerName: string) {
        const player = this.getPlayerByName(playerName);
        if(player?.outfit) {
            this.cardClicked(playerName, player.outfit.uuid);
        }
    }

    cardClicked(sourcePlayer: string, cardId: string) {
        const player = this.getPlayerByName(sourcePlayer);
        const card = this.allCards.find(card => card.uuid === cardId);

        if(!player || !card) {
            return;
        }

        if(this.pipeline.handleCardClicked(player, card)) {
            return;
        }

        card.onClick(player);
    }

    cardHasMenuItem(card: DrawCard, player: Player, menuItem: {command?: string; method?: string; arg?: unknown; anyPlayer?: boolean; triggeringPlayer?: string}) {
        const menu = card.getMenu(player) || [];
        return menu.some(m => {
            return m.method === menuItem.method;
        });
    }

    callCardMenuCommand(card: DrawCard, player: Player, menuItem: {command?: string; method?: string; arg?: unknown; anyPlayer?: boolean; triggeringPlayer?: string}) {
        const handler = menuItem.method && Reflect.get(card, menuItem.method);
        if(typeof handler !== 'function' || !this.cardHasMenuItem(card, player, menuItem)) {
            return;
        }

        Reflect.apply(handler, card, [player, menuItem.arg]);
    }

    menuItemClick(sourcePlayer: string, cardId: string, menuItem: {command?: string; method?: string; arg?: unknown; anyPlayer?: boolean; triggeringPlayer?: string}) {
        const player = this.getPlayerByName(sourcePlayer);

        if(!player) {
            return;
        }

        if(menuItem.command === 'click') {
            this.cardClicked(sourcePlayer, cardId);
            return;
        }

        const card = this.allCards.find(card => card.uuid === cardId);

        if(!card) {
            return;
        }

        switch(card.location) {
            case 'legend':
                if(player.legend) {
                    this.callCardMenuCommand(player.legend, player, menuItem);
                }
                break;
            case 'hand':
            case 'draw hand':
            case 'play area':
                if(!player.isAllowed(card, menuItem.triggeringPlayer)) {
                    return;
                }

                this.callCardMenuCommand(card, player, menuItem);
                break;
        }
    }

    showDrawDeck(playerName: string, newValue?: boolean | null) {
        const player = this.getPlayerByName(playerName);

        if(!player) {
            return;
        }

        if(newValue === null || newValue === undefined) {
            newValue = !player.showDeck;
        }

        if(Number(player.showDeck) ^ Number(newValue)) {
            player.setDrawDeckVisibility(newValue);

            if(newValue) {
                this.addAlert('danger', '{0} is looking at their deck', player);
            } else {
                this.addAlert('info', '{0} stops looking at their deck', player);
            }
        }
    }

    drop(playerName: string, cardId: string, target: string, gameLocation: string | null | undefined, targetPlayerName?: string | null) {
        const player = this.getPlayerByName(playerName);
        const targetPlayer = targetPlayerName ? this.getPlayerByName(targetPlayerName) : undefined;
        const card = this.allCards.find(card => card.uuid === cardId);

        if(!player || !card) {
            return;
        }

        const command = new DropCommand(this, player, card, target, gameLocation || undefined, targetPlayer);
        command.execute();
    }

    /**
     * Spends a specified amount of ghostrock for a player. "Spend" refers to any
     * usage of ghostrock that returns ghostrock to the bank as part of Shoppin',
     * an ability cost, or ghostrock that has been moved from a player's stash to a card.
     *
     * @param {Object} spendParams
     * @param {number} spendParams.amount
     * The amount of ghostrock being spent
     * @param {Player} spendParams.player
     * The player whose ghostrock is being spent
     * @param {string} spendParams.playingType
     * The type of usage for the ghostrock (e.g. 'shoppin', 'ability', etc)
     * @param {Function} callback
     * Optional callback that will be called after the ghostrock has been spent
     */
    /** @param {import('./types/paymentCosts.js').PaymentParameters & {amount: number | undefined, player: import('./types/paymentCosts.js').PaymentPlayer}} spendParams
     * @param {(payments: import('./types/ghostRock.js').GhostRockPayment[]) => unknown} [callback] */
    spendGhostRock(spendParams: GhostRockSpend<Player, unknown>, callback: (payments: GhostRockPayment[]) => unknown = () => true) {
        const activePlayer = spendParams.activePlayer || (this.currentAbilityContext?.player instanceof Player ? this.currentAbilityContext.player : undefined);
        spendParams = Object.assign({ playingType: PlayingTypes.Ability, activePlayer: activePlayer }, spendParams);

        this.queueStep(new ChooseGRSourceAmounts(this, spendParams, callback));
    }

    /**
     * Transfers ghostrock from one ghostrock source to another. Both the source and the
     * target for the transfer can be either a card or a player.
     *
     * @param {Object} transferParams
     * @param {number} transferParams.amount
     * The amount of ghostrock being moved
     * @param {(BaseCard|Player)} transferParams.from
     * The source object from which ghostrock is being moved
     * @param {(BaseCard|Player)} transferParams.to
     * The target object to which ghostrock is being moved
     */
    transferGhostRock(transferParams: {from: Player | DrawCard; to: Player | DrawCard; amount: number; activePlayer?: Player}) {
        const { from, to, amount } = transferParams;
        let appliedGR = Math.min(from.ghostrock, amount);

        if(from instanceof Player) {
            const activePlayer = transferParams.activePlayer || (this.currentAbilityContext?.player instanceof Player ? this.currentAbilityContext.player : undefined);
            appliedGR = Math.min(from.getSpendableGhostRock({ player: from, activePlayer: activePlayer }), amount);
            this.spendGhostRock({ amount: appliedGR, player: from, activePlayer: activePlayer }, () => {
                to.modifyGhostRock(appliedGR);
                this.raiseEvent('onGhostRockTransferred', { source: from, target: to, amount: appliedGR });
            });
            return;
        }

        from.modifyGhostRock(-appliedGR);
        to.modifyGhostRock(appliedGR);

        this.raiseEvent('onGhostRockTransferred', { source: from, target: to, amount: appliedGR });
    }

    /**
     * Returns the specified amount of ghostrock from a player to the bank.
     *
     * @param {Object} params
     * @param {Player} params.player The player whose stash will be deducted
     * @param {number} params.amount The amount of ghostrock being returned
     */
    returnGhostRockToBank(params: {player: Player; amount: number}) {
        const { player, amount } = params;
        const appliedAmount = Math.min(player.ghostrock, amount);

        player.modifyGhostRock(-appliedAmount);
    }

    clone(): Game {
        const clonedGame = _.cloneDeep(this);
        clonedGame.queueSimpleStep = (func => func());
        return clonedGame;
    }

    simulateSundown(parClonedGame?: Game) {
        if(this.currentPhase === PhaseNames.Sundown) {
            return this;
        }
        const clonedGame = this.simulateEndOfShootout(parClonedGame);
        return this.withSimulationBindings(clonedGame, () => {
            if(clonedGame.currentPhase === PhaseNames.Gambling) {
                clonedGame.effectEngine.onPhaseEnded({ phase: PhaseNames.Gambling });
                clonedGame.currentPhase = PhaseNames.Upkeep;
                clonedGame.effectEngine.reapplyStateDependentEffects();
            }
            if(clonedGame.currentPhase === PhaseNames.Upkeep) {
                clonedGame.effectEngine.onPhaseEnded({ phase: PhaseNames.Upkeep });
                clonedGame.currentPhase = PhaseNames.HighNoon;
                clonedGame.effectEngine.reapplyStateDependentEffects();
            }
            clonedGame.effectEngine.onPhaseEnded({ phase: PhaseNames.HighNoon });
            clonedGame.currentPhase = '';
            clonedGame.effectEngine.reapplyStateDependentEffects();
            for(const player of clonedGame.getPlayers()) {
                player.phase = '';
            }

            clonedGame.effectEngine.onAtEndOfPhase({ phase: PhaseNames.HighNoon });
            clonedGame.currentPhase = PhaseNames.Sundown;
            for(const player of clonedGame.getPlayers()) {
                player.phase = PhaseNames.Sundown;
            }

            clonedGame.effectEngine.reapplyStateDependentEffects();
            return clonedGame;
        });
    }

    simulateEndOfShootout(clonedGame?: Game): Game {
        if(!clonedGame) {
            clonedGame = this.clone();
        }
        if(!this.shootout) {
            return clonedGame;
        }
        return this.withSimulationBindings(clonedGame, () => {
            clonedGame.effectEngine.onShootoutRoundFinished();
            clonedGame.effectEngine.onShootoutPhaseFinished();
            clonedGame.currentPhase = '';
            clonedGame.shootout = null;
            clonedGame.effectEngine.reapplyStateDependentEffects();
            for(const player of clonedGame.getPlayers()) {
                player.phase = '';
            }

            clonedGame.currentPhase = PhaseNames.HighNoon;
            for(const player of clonedGame.getPlayers()) {
                player.phase = PhaseNames.HighNoon;
            }

            clonedGame.effectEngine.reapplyStateDependentEffects();
            return clonedGame;
        });
    }

    simulateShootout(playWindow: string = 'shootout plays', gamelocation: string): Game | undefined {
        if(this.currentPhase === PhaseNames.Shootout) {
            return this.clone();
        }
        if(this.currentPhase !== PhaseNames.HighNoon) {
            return;
        }
        const clonedGame = this.clone();
        const leader = clonedGame.getDudesInPlay(undefined).find((card): card is DudeCard => card instanceof DudeCard);
        if(!leader) {
            return;
        }
        const opponent = clonedGame.getOpponents(leader.controller)[0];
        const mark = opponent?.outfit;
        if(!mark) {
            return;
        }
        return this.withSimulationBindings(clonedGame, () => {
            clonedGame.shootout = new Shootout(clonedGame, PhaseNames.HighNoon, leader, mark, {isSimulation: true});
            clonedGame.shootout.gamelocation = gamelocation;
            clonedGame.currentPhase = PhaseNames.Shootout;
            for(const player of clonedGame.getPlayers()) {
                player.phase = PhaseNames.Shootout;
            }
            clonedGame.currentPlayWindow = new PlayWindow<DrawCard, Player, Game>(clonedGame, playWindow, playWindow);
            clonedGame.effectEngine.reapplyStateDependentEffects();
            return clonedGame;
        });
    }

    private withSimulationBindings<Result>(clonedGame: Game, evaluate: () => Result): Result {
        const bindings = this.allCards.map(card => ({card, game: card.game}));
        try {
            for(const {card} of bindings) {
                card.game = clonedGame;
            }
            return evaluate();
        } finally {
            for(const {card, game} of bindings) {
                card.game = game;
            }
        }
    }

    checkWinCondition() {
        if((new Set<unknown>([PhaseNames.HighNoon, PhaseNames.Sundown, PhaseNames.Shootout])).has(this.currentPhase)) {
            const gameToCheck = this.simulateSundown();
            gameToCheck.getPlayers().forEach(player => {
                const realPlayer = this.getPlayerByName(player.name);
                if(!realPlayer) {
                    throw new TypeError('Simulated player is absent from the live game');
                }
                if(Number(!realPlayer.currentCheck) & Number(player.isInCheck())) {
                    this.addAlert('warning', 'CHECK: {0} is in check', realPlayer);
                }
                if(!realPlayer) {
                    throw new TypeError('Simulated player is absent from the live game');
                }
                realPlayer.currentCheck = player.currentCheck;
            });
        }
    }

    /** @returns {import('./types/shootouts.js').ShootoutTiebreak} */
    resolveTiebreaker(player1: Player, player2: Player, isForLowball = false): import('./types/shootouts.js').ShootoutTiebreak {
        if(player1.rankModifier !== 0 && player2.rankModifier !== 0) {
            return { decision: 'exact tie' };
        }
        if(player1.rankModifier || player2.rankModifier) {
            const moddedPlayer = player1.rankModifier !== 0 ? player1 : player2;
            const unmoddedPlayer = moddedPlayer === player1 ? player2 : player1;
            return {
                winner: unmoddedPlayer,
                loser: moddedPlayer,
                decision: 'rank modifier'
            };
        }
        const firstRank = player1.requireHandRank();
        const secondRank = player2.requireHandRank();
        if(!firstRank.tiebreaker || !secondRank.tiebreaker) {
            return { decision: 'exact tie' };
        }
        for(let i = 0; i < Math.max(firstRank.tiebreaker.length, secondRank.tiebreaker.length); i++) {
            const firstValue = Number(firstRank.tiebreaker[i] ?? 0);
            const secondValue = Number(secondRank.tiebreaker[i] ?? 0);
            if(firstValue > secondValue) {
                return isForLowball ? { winner: player2, loser: player1, decision: 'tiebreaker' } : { winner: player1, loser: player2, decision: 'tiebreaker' };
            }
            if(firstValue < secondValue) {
                return isForLowball ? { winner: player1, loser: player2, decision: 'tiebreaker' } : { winner: player2, loser: player1, decision: 'tiebreaker' };
            }
        }
        const firstHighCards = firstRank.tiebreakerHighCards || [];
        const secondHighCards = secondRank.tiebreakerHighCards || [];
        // Lowball jokers have a printed null value and are omitted from the
        // evaluator's kicker arrays. Compare that missing value as zero in either order.
        for(let i = 0; i < Math.max(firstHighCards.length, secondHighCards.length); i++) {
            const firstValue = Number(firstHighCards[i]?.value ?? 0);
            const secondValue = Number(secondHighCards[i]?.value ?? 0);
            if(firstValue > secondValue) {
                return isForLowball ? { winner: player2, loser: player1, decision: 'tiebreaker' } : { winner: player1, loser: player2, decision: 'tiebreaker' };
            }
            if(firstValue < secondValue) {
                return isForLowball ? { winner: player1, loser: player2, decision: 'tiebreaker' } : { winner: player2, loser: player1, decision: 'tiebreaker' };
            }
        }
        return { decision: 'exact tie' };
    }

    recordDraw(lastPlayer: Player) {
        if(this.winner) {
            return;
        }

        this.addAlert('info', 'The game ends in a draw because {0} cannot win the game', lastPlayer);
        this.winner = { name: 'DRAW' };
        this.finishedAt = new Date();
        this.winReason = 'draw';

        if(!this.router) {
            throw new TypeError('Game router is not configured');
        }
        if(!this.router) {
            throw new TypeError('Game router is not configured');
        }
        this.router.gameWon(this);
    }

    recordWinner(winner: Player, reason: string | undefined) {
        if(this.winner) {
            return;
        }

        if(this.isSolo()) {
            const humanPlayer = this.getPlayers().find(player => player !== this.automaton);
            if(!humanPlayer) {
                throw new TypeError('Solo game has no human player');
            }
            this.soloScore = humanPlayer.braggingRightsScore();
            this.addAlert('success', '{0} has won the game with final score: {1}', winner, typeof this.soloScore === 'object' ? this.soloScore.finalScore : this.soloScore);
        } else {
            this.addAlert('success', '{0} has won the game', winner);
        }

        this.winner = winner;
        this.finishedAt = new Date();
        this.winReason = reason;

        if(!this.router) {
            throw new TypeError('Game router is not configured');
        }
        this.router.gameWon(this);
    }

    changeStat(playerName: string, stat: string, value: number, forAutomaton?: boolean | null) {
        let player = this.getPlayerByName(playerName);
        if(forAutomaton) {
            player = this.automaton;
        }
        if(!player) {
            return;
        }

        if(stat !== 'ghostrock' && stat !== 'control' && stat !== 'influence') {
            return;
        }
        if(stat === 'influence') {
            return;
        }
        const target = player;

        target[stat] += value;

        if(target[stat] < 0) {
            target[stat] = 0;
        } else {
            this.addAlert('danger', '{0} sets {1} to {2} ({3})', player, stat, target[stat], (value > 0 ? '+' : '') + value);
        }
    }

    chat(playerName: string, message: string) {
        const player = this.playersAndSpectators[playerName];
        const args = message.split(' ');

        if(!player) {
            return;
        }

        if(isPlayerParticipant(player)) {
            if(this.chatCommands.executeCommand(player, args[0], args)) {
                return;
            }

            const card = Object.values(this.cardData).find(c => {
                return c.title.toLowerCase() === message.toLowerCase();
            });

            if(card) {
                this.gameChat.addChatMessage('{0} {1}', player, card);

                return;
            }
        }

        this.gameChat.addChatMessage('{0} {1}', player, message);
    }

    concede(playerName: string) {
        const player = this.getPlayerByName(playerName);

        if(!player) {
            return;
        }

        this.addAlert('info', '{0} concedes', player);
        player.lost = true;

        const remainingPlayers = this.getPlayers().filter(player => !player.lost);

        if(remainingPlayers.length === 1) {
            this.recordWinner(remainingPlayers[0], 'concede');
        }
    }

    selectDeck(playerName: string, deck: EngineDeckData & {selected?: boolean; name?: string}) {
        const player = this.getPlayerByName(playerName);

        if(!player) {
            return;
        }

        player.selectDeck(deck);
    }

    selectDeckForAutomaton(deck: EngineDeckData & {selected?: boolean; name?: string}) {
        if(!this.automaton) {
            return;
        }

        this.automaton.selectDeck(deck);
    }

    discardFromDrawHand(playerName: string, discardType: unknown) {
        const player = this.getPlayerByName(playerName);
        const selectedCards = player?.promptState.selectedCards.filter((card): card is DrawCard => this.allCards.includes(card as DrawCard));

        if(!player || !selectedCards || selectedCards.length === 0) {
            return;
        }

        let cards = selectedCards;
        if(discardType === 'keep') {
            cards = player.drawHand.filter(card => !selectedCards.includes(card));
        }
        player.discardCards(cards);
        this.addMessage('{0} discards {1} from draw hand', player, cards);
        this.clearDrawHandSelection(playerName);
    }

    clearDrawHandSelection(playerName: string) {
        const player = this.getPlayerByName(playerName);
        if(!player) {
            return;
        }
        player.clearSelectedCards();
        this.pipeline.clearSelectedCards(player);
    }

    shuffleDeck(playerName: string) {
        const player = this.getPlayerByName(playerName);
        if(!player) {
            return;
        }

        this.addAlert('danger', '{0} shuffles their deck', player);

        player.shuffleDrawDeck();
    }

    promptWithMenu(player: Player, contextObj: object, properties: MenuPromptProperties<CardTarget>) {
        this.queueStep(MenuPrompt.legacy(this, player, contextObj, properties));
    }

    promptForCardName(properties: ConstructorParameters<typeof CardNamePrompt<Player, CardData, Game>>[1]) {
        this.queueStep(new CardNamePrompt(this, properties));
    }

    promptForSuit(player: Player, title: string, method: string, context: object, source: import('./types/prompts.js').PromptSource) {
        const buttonsSuit = ['Spades', 'Hearts', 'Clubs', 'Diams'].map(suit => {
            return { text: suit, method: method, arg: suit};
        });
        this.promptWithMenu(player, context, {
            activePrompt: {
                menuTitle: title,
                buttons: buttonsSuit
            },
            source: source
        });
    }

    promptForValue<Method extends string, Context extends Record<Method, (player: Player, value: number) => unknown>>(player: Player, title: string, method: Method, context: Context, source: unknown, condition: (player: Player, value: number) => boolean = () => true) {
        this.queueStep(new ValuePrompt<Player, Method, Context, Game>(this, player, title, method, context, source, condition));
    }

    promptForSelect<Card extends CardTarget = CardTarget, Context extends import('./types/selectors.js').SelectionState<Card> | undefined = undefined>(player: Player, properties: CardSelectionProperties<Card, Player, Context>) {
        // Selectors restrict the candidate type; the pipeline stores prompts together after that boundary.
        const storedProperties = properties as CardSelectionProperties<CardTarget, Player, Context>;
        this.queueStep(new SelectCardPrompt(this, player, storedProperties));
    }

    promptForLocation(player: Player, properties: ConstructorParameters<typeof SelectLocationPrompt<CardTarget, Player, undefined, Game>>[2]) {
        this.queueStep(new SelectLocationPrompt<CardTarget, Player, undefined, Game>(this, player, properties));
    }

    promptForYesNo(player: Player, properties: ConstructorParameters<typeof ChooseYesNoPrompt<CardTarget, Player, Game>>[2]) {
        this.queueStep(new ChooseYesNoPrompt(this, player, properties));
    }

    promptForDeckSearch(player: Player, properties: import('./types/specializedPrompts.js').DeckSearchProperties<DrawCard, Player>) {
        this.raiseEvent('onBeforeDeckSearch', { source: properties.source, player: player }, event => {
            this.queueStep(new DeckSearchPrompt(this, event.player, properties));
        });
    }

    /** @param {{condition?: (opponent: Player, context?: object) => boolean, context?: object, enabled?: (opponent: Player) => boolean, onSelect: (opponent: Player) => unknown, onCancel?: () => unknown}} properties */
    promptForOpponentChoice(player: Player, properties: {condition?: (opponent: Player, context?: object) => boolean; context?: object; enabled?: (opponent: Player) => boolean; onSelect(opponent: Player): unknown; onCancel?(): unknown}) {
        const {condition = () => true, enabled, onSelect, onCancel} = properties;
        const finalCondition = (opponent: Player, context?: object) => opponent !== player && condition(opponent, context);

        this.queueStep(new ChoosePlayerPrompt(this, player, {
            enabled,
            onSelect,
            onCancel,
            condition: finalCondition,
            activePromptTitle: 'Select an opponent',
            waitingPromptTitle: 'Waiting for player to select an opponent'
        }));
    }

    menuButton(playerName: string, arg: unknown, method?: string | null, promptId?: string | null) {
        const player = this.getPlayerByName(playerName);
        if(!player) {
            return;
        }

        if(this.pipeline.handleMenuCommand(player, arg, method, promptId)) {
            return true;
        }
    }

    toggleTimerSetting(playerName: string, settingName: 'actions' | 'abilities' | 'shootoutAbilities' | 'windowTimer', toggle: boolean | number) {
        const player = this.getPlayerByName(playerName);
        if(!player) {
            return;
        }

        if(settingName === 'windowTimer') {
            if(typeof toggle === 'number' && Number.isInteger(toggle) && toggle >= 0 && toggle <= 10) {
                player.timerSettings.windowTimer = toggle;
            }
        } else if(typeof toggle === 'boolean') {
            player.timerSettings[settingName] = toggle;
        }
    }

    togglePauseTimer(_playerName?: string) {
        this.timeLimit.togglePauseTimer();
    }

    initialise() {
        const players: Game['playersAndSpectators'] = {};

        for(const player of Object.values(this.playersAndSpectators)) {
            if(!player.left) {
                players[player.name] = player;
            }
        }

        this.playersAndSpectators = players;

        if(this.useGameTimeLimit) {
            const timeLimitStartType = 'whenFirstLowballRevealed' as const;
            const timeLimitInMinutes = this.gameTimeLimit;
            this.timeLimit.initialiseTimeLimit(timeLimitStartType, timeLimitInMinutes);
        }

        for(const player of this.getPlayers()) {
            player.initialise();
        }

        this.pipeline.initialise([
            Phases.createStep<DrawCard, Player, Game>('setup', this),
            new SimpleStep(this, () => this.beginRound())
        ]);

        this.playStarted = true;
        this.startedAt = new Date();

        this.round = 0;

        this.continue();
    }

    gatherAllCards() {
        this.allCards = this.getPlayers().reduce((cards, player) => {
            if(!player.preparedDeck) {
                throw new TypeError('Game cards require prepared decks');
            }
            return cards.concat(player.preparedDeck.allCards);
        }, [] as DrawCard[]);
    }

    checkForTimeExpired() {
        if(this.timeLimit.isTimeLimitReached && !this.finishedAt) {
            this.determineWinnerAfterTimeLimitExpired();
        }
    }

    beginRound() {
        // Reset phases to the standard game flow.
        this.remainingPhases = Phases.names();

        this.raiseEvent('onBeginRound');
        this.queueSimpleStep(() => {
            // Loop through individual phases, queuing them one at a time. This
            // will allow additional phases to be added.
            if(this.remainingPhases.length !== 0) {
                const phase = this.remainingPhases.shift();
                this.queueStep(Phases.createStep<DrawCard, Player, Game>(phase!, this));
                return false;
            }
        });
        this.queueStep(new SimpleStep(this, () => this.beginRound()));
    }

    endRound() {
        this.raiseEvent('onRoundEnded');

        this.getPlayers().forEach(player => player.resetForRound());
        this.round = Number(this.round) + 1;
        this.headlineUsed = false;
        this.addAlert('endofround', 'End of day {0}', this.round);
        this.addAlert('startofround', 'Day {0}', this.round + 1);

        this.checkForTimeExpired();
    }

    wasHeadlineUsed() {
        if(this.shootout) {
            return this.shootout.headlineUsed;
        }
        return this.headlineUsed;
    }

    addPhase(phase: Parameters<typeof Phases.createStep>[0]) {
        this.remainingPhases.unshift(phase);
    }

    queueStep(step: QueuedStep<Player, DrawCard>) {
        this.pipeline.queueStep(step);
    }

    queueSimpleStep(handler: () => import('./types/pipeline.js').StepResult) {
        this.pipeline.queueStep(new SimpleStep(this, handler));
    }

    getCurrentPlayWindowName() {
        if(!this.currentPlayWindow) {
            return;
        }
        return this.currentPlayWindow.name;
    }

    isShootoutPlayWindow() {
        return this.getCurrentPlayWindowName() === 'shootout plays' || this.getCurrentPlayWindowName() === 'shootout resolution';
    }

    makePlayOutOfOrder(player: Player, card: DrawCard, properties?: object) {
        if(this.currentPlayWindow) {
            this.currentPlayWindow.makePlayOutOfOrder(player, card, properties);
        }
    }

    markActionAsTaken(context: EngineFrame & {player: Player}) {
        if(this.currentPlayWindow) {
            if(!this.currentPlayWindow.doNotMarkActionAsTaken) {
                if(!context.player.equals(this.currentPlayWindow.currentPlayer)) {
                    this.addAlert('danger', '{0} uses {1} during {2}\'s turn in the {3} phase/step', context.player, context.source, this.currentPlayWindow.currentPlayer, this.getCurrentPlayWindowName());
                }
                if(context.ability) {
                    this.currentPlayWindow.markActionAsTaken(context.player);
                }
            } else {
                this.currentPlayWindow.onMakePlayDone();
            }
        } else if(this.currentPhase !== 'setup' || this.hasOpenReactionWindow()) {
            this.addAlert('danger', '{0} uses {1} outside of a play window', context.player, context.source);
        }
    }

    get currentAbilityContext() {
        if(this.abilityContextStack.length === 0) {
            return null;
        }

        return this.abilityContextStack[this.abilityContextStack.length - 1];
    }

    pushAbilityContext(context: EngineFrame) {
        this.abilityContextStack.push(context);
    }

    popAbilityContext() {
        this.abilityContextStack.pop();
    }

    resolveAbility<Choices extends object = EngineTargets, Context extends import('./types/resolution.js').ResolverContext<DrawCard, Player, Choices> = import('./types/resolution.js').ResolverContext<DrawCard, Player, Choices>, Ability extends import('./types/resolution.js').ResolverAbility<NoInfer<Context>, DrawCard, Player, Choices> = import('./types/resolution.js').ResolverAbility<Context, DrawCard, Player, Choices>>(ability: Ability, context: Context) {
        this.queueStep(new AbilityResolver<DrawCard, Player, Choices, Context, Ability, Game>(this, ability, context));
    }

    resolveStandardAbility(ability: import('./types/resolution.js').ResolverAbility<import('./types/standardPlay.js').StandardPlayContext, DrawCard, Player, EngineTargets>, player: Player, source: DrawCard) {
        const abilityContext = new AbilityContext<Game, Player, DrawCard, NonNullable<import('./types/standardPlay.js').StandardPlayContext['ability']>, import('./types/cardCosts.js').EngineAbilityCosts, EngineTargets>({
            ability: ability instanceof BaseAbilityClass ? ability : undefined,
            game: this, source, player
        });
        this.resolveAbility<EngineTargets, typeof abilityContext, typeof ability>(ability, abilityContext);
    }

    openAbilityWindow(properties: {abilityType: import('./types/events.js').TriggeredAbilityType; event: EventNode}) {
        const windowClass = ['traitreaction', 'traitbeforereaction'].includes(properties.abilityType) ? TraitTriggeredAbilityWindow : TriggeredAbilityWindow;
        const window = new windowClass(this, { abilityType: properties.abilityType, event: properties.event });
        this.abilityWindowStack.push(window);
        this.queueStep(window);
        this.queueSimpleStep(() => {
            this.abilityWindowStack.pop();
        });
    }

    openReactionBeforeWindowForAttachedEvents(event: EventNode) {
        let attachedEvents: EventNode[] = [];
        for(const concurrentEvent of event.getConcurrentEvents()) {
            attachedEvents = attachedEvents.concat(concurrentEvent.attachedEvents || []);
            if(concurrentEvent.clearAttachedEvents) {
                concurrentEvent.clearAttachedEvents();
            }
        }

        if(attachedEvents.length === 0) {
            return;
        }

        const groupedEvent = new SimultaneousEvents();
        for(const attachedEvent of attachedEvents) {
            groupedEvent.addChildEvent(attachedEvent);
        }

        this.queueStep(new ReactionBeforeWindow(this, groupedEvent, () => this.postEventCalculations()));
    }

    registerAbility(ability: object, event: import('./types/triggeredAbilities.js').AbilityTriggerEvent) {
        if(!this.isWindowAbility(ability)) {
            throw new TypeError('Reaction registration requires a game reaction');
        }
        const reverseStack = [...this.abilityWindowStack].reverse();
        const window = reverseStack.find(window => window.canTriggerAbility(ability));

        if(!window) {
            return;
        }

        window.registerAbility(ability, event);
    }

    clearAbilityResolution(ability: object) {
        if(!this.isWindowAbility(ability)) {
            throw new TypeError('Reaction resolution requires a game reaction');
        }
        for(const window of this.abilityWindowStack) {
            window.clearAbilityResolution(ability);
        }
    }

    private isWindowAbility(ability: object): ability is WindowAbility {
        return ability instanceof TriggeredAbilityClass && ability.game === this;
    }

    hasOpenReactionWindow() {
        return this.abilityWindowStack.length !== 0;
    }

    before<Name extends GameEventName>(eventName: Name, handler: EventHandler<import('./types/gameEvents.js').GameEvent<Name>>, useOnce?: boolean, condition?: (event: import('./types/gameEvents.js').GameEvent<Name>) => boolean): void;
    before(eventName: string, handler: EventHandler<EventNode>, useOnce?: boolean, condition?: (event: EventNode) => boolean): void;
    before(eventName: string, handler: EventHandler<never>, useOnce: boolean = true, condition: (event: never) => boolean = () => true) {
        // Named callbacks retain identity in storage; dispatch is keyed by the same event name.
        const beforeHandler = { handler: handler as EventHandler<EventNode>, useOnce: useOnce, condition: condition as (event: EventNode) => boolean };
        if(!this.beforeEventHandlers[eventName]) {
            this.beforeEventHandlers[eventName] = [beforeHandler];
        } else {
            this.beforeEventHandlers[eventName].push(beforeHandler);
        }
    }

    removeBefore(eventName: string, handler: EventHandler<EventNode>) {
        this.beforeEventHandlers[eventName] = this.beforeEventHandlers[eventName].filter(beforeHandler =>
            beforeHandler.handler !== handler);
        if(!this.beforeEventHandlers[eventName].length) {
            delete this.beforeEventHandlers[eventName];
        }
    }

    onceConditional<Name extends GameEventName>(eventName: Name, params: {condition?: (event: import('./types/gameEvents.js').GameEvent<Name>) => unknown; until?: string}, handler: (event: import('./types/gameEvents.js').GameEvent<Name>) => unknown): (event: import('./types/gameEvents.js').GameEvent<Name>) => void;
    onceConditional<Payload extends object = EventNode & {ability?: object}>(eventName: string, params: {condition?: (event: Payload) => unknown; until?: string}, handler: (event: Payload) => unknown): (event: Payload) => void;
    onceConditional<Payload extends object = EventNode & {ability?: object}>(eventName: string, params: {condition?: (event: Payload) => unknown; until?: string}, handler: (event: Payload) => unknown) {
        const updatedParams = Object.assign({ condition: (event: Payload) => {
            void event; return true;
        }, until: 'onRoundEnded'}, params);
        const conditionalHandler = (event: Payload) => {
            if(!updatedParams.condition(event)) {
                this.onceConditional(eventName, updatedParams, handler);
                return;
            }
            handler(event);
        };
        this.once(eventName, conditionalHandler);
        this.once(updatedParams.until, () => this.removeListener(eventName, conditionalHandler));
        return conditionalHandler;
    }

    raiseEvent<const Name extends import('./types/gameEvents.js').EmptyGameEventName>(eventName: Name): import('./types/gameEvents.js').GameEvent<Name>;
    raiseEvent<const Name extends GameEventName, Payload extends GameEventPayloads[Name]>(eventName: Name, params: Payload, handler?: EventHandler<Event<Payload> & Payload>): Event<Payload> & Payload & {name: Name};
    raiseEvent<const Name extends string, Payload extends object = Record<string, never>>(eventName: Name & (Name extends GameEventName ? never : unknown), params?: Payload, handler?: EventHandler<Event<Payload> & Payload>): Event<Payload> & Payload;
    raiseEvent<Payload extends object = Record<string, never>>(eventName: string, params: Payload = {} as Payload, handler?: EventHandler<Event<Payload> & Payload>) {
        if(!handler) {
            handler = () => true;
        }
        const event = new Event(eventName, params, handler).withPayload();

        this.queueStep(new EventWindow(this, event, () => this.postEventCalculations()));
        return event;
    }

    /**
     * Raises multiple events whose resolution is performed atomically. Any
     * abilities triggered by these events will appear within the same prompt
     * for the player.
     */
    raiseAtomicEvent(events: {name: string; params: object; handler?: (event: never) => unknown}[]) {
        const event = new AtomicEvent();
        for(const childEventProperties of events) {
            const childEvent = new Event(childEventProperties.name, childEventProperties.params, childEventProperties.handler ? event => Reflect.apply(childEventProperties.handler!, childEventProperties, [event]) : undefined);
            event.addChildEvent(childEvent);
        }
        this.queueStep(new EventWindow(this, event, () => this.postEventCalculations()));
    }

    /**
     * Raises the same event across multiple cards as well as a wrapping plural
     * version of the event that lists all cards.
     */
    raiseSimultaneousEvent<Payload extends object>(cards: DrawCard[], properties: {eventName: string; params: Payload; handler?: EventHandler<Event<Payload & {cards: DrawCard[]}> & Payload & {cards: DrawCard[]}>; postHandler?: EventHandler<Event<Payload & {cards: DrawCard[]}> & Payload & {cards: DrawCard[]}>; perCardEventName: string; perCardHandler?: EventHandler<Event<Payload & {card: DrawCard}> & Payload & {card: DrawCard}>}) {
        const event = new GroupedCardEvent<DrawCard, Payload>(properties.eventName, Object.assign({ cards: cards }, properties.params), properties.handler, properties.postHandler);
        for(const card of cards) {
            const perCardParams = Object.assign({ card: card }, properties.params);
            const childEvent = new Event(properties.perCardEventName, perCardParams, properties.perCardHandler);
            event.addChildEvent(childEvent);
        }

        this.queueStep(new EventWindow(this, event, () => this.postEventCalculations()));
    }

    resolveEvent(event: EventNode) {
        this.queueStep(new EventWindow(this, event, () => this.postEventCalculations()));
    }

    resolveGameAction<Context, Result extends EventNode>(action: {allow(context: Context): boolean | null | undefined; createEvent(context: Context): Result}, props: Context): Result | NullEvent<Result>;
    resolveGameAction<Result extends EventNode>(action: {allow(context: undefined): boolean | null | undefined; createEvent(context: undefined): Result}): Result | NullEvent<Result>;
    resolveGameAction(action: {allow(context: never): boolean | null | undefined; createEvent(context: never): EventNode}, props?: unknown): EventNode | NullEvent {
        if(!Reflect.apply(action.allow, action, [props])) {
            return new NullEvent();
        }

        const event: EventNode = Reflect.apply(action.createEvent, action, [props]);
        this.resolveEvent(event);
        return event;
    }

    /**
     * Function that executes after the handler for each Event has executed. In
     * terms of overall engine it is useful for things that require regular
     * checks, such as state dependent effects, attachment validity, and others.
     */
    postEventCalculations() {
        this.effectEngine.recalculateDirtyTargets();
        this.effectEngine.reapplyStateDependentEffects();
    }

    updateEffectsOnCard(card: EffectTarget, predicate: (effect: ManagedEffect) => boolean) {
        const effects = this.effectEngine.getAllEffectsOnCard(card, predicate);
        if(effects) {
            effects.forEach(effect => effect.updateAppliedTarget(card));
        }
    }

    isPhaseSkipped(name: EffectPhase) {
        return !!this.skipPhase[name];
    }

    discardFromPlay(cards: DrawCard[], callback: CardCallback = () => true, options?: ActionOptions, context?: EngineFrame | null) {
        const inPlayCards = cards.filter(card => card.location === 'play area');
        if(inPlayCards.length === 0) {
            return false;
        }

        // The player object used is irrelevant - it shouldn't be referenced by
        // any abilities that respond to cards being discarded from play. This
        // should be a temporary workaround until better support is added for
        // simultaneous resolution of events.
        inPlayCards[0].owner.discardCards(inPlayCards, callback, options, context);
        return true;
    }

    discardDrawHands() {
        this.getPlayers().forEach(player => player.discardDrawHand());
    }

    drawHands(numberToDraw: number = 5, context?: EngineFrame | null, reason?: string) {
        this.getPlayers().forEach(player => player.drawCardsToDrawHand(numberToDraw, context, reason));
    }

    revealHands() {
        this.raiseEvent('onDrawHandsRevealed', { shootout: this.shootout }, () => {
            this.getPlayers().forEach(player => player.revealDrawHand());
        });
    }

    /** @returns {import('./dudecard.js')[]} */
    getAvailableKfDudes<Context extends {player: Player; source: DrawCard; ability?: {actionContext?: {gameAction?: import('./types/selectors.js').SelectorGameAction<CardTarget, Context>}; playTypePlayed?(context: Context): import('./types/resolution.js').AbilityPlayType | undefined}}>(context: Context, needUnbooted = false): DudeCard[] {
        const ability = context.ability;
        if(!ability) {
            throw new TypeError('Kung Fu eligibility requires an ability context');
        }
        const kfDudes = context.player.cardsInPlay.filter((card): card is DudeCard => {
            if(!(card instanceof DudeCard) || !card.canPerformTechnique(context.source) || needUnbooted && card.booted) {
                return false;
            }
            const action = ability.actionContext?.gameAction;
            const gameAction = typeof action === 'function' ? action(card, context) : action;
            return !ability.actionContext || gameAction === undefined || card.allowGameAction(gameAction, context);
        });
        if(this.shootout) {
            if(ability.playTypePlayed?.(context) === 'shootout:join') {
                return kfDudes.filter(dude => !dude.isParticipating());
            }
            return kfDudes.filter(dude => dude.isParticipating());
        }
        return kfDudes;
    }

    takeControl(player: Player, card: DrawCard, callback: () => unknown = () => true) {
        const oldController = card.controller;
        const newController = player;

        if(oldController.equals(newController)) {
            return;
        }

        if(!newController.canPutIntoPlay(card)) {
            return;
        }

        this.applyGameAction('takeControl', card, card => {
            const originalLocation = card.location;
            oldController.removeCardFromPile(card);
            oldController.allCards = (oldController.allCards || []).filter(c => !c.equals(card));
            if(originalLocation === 'play area') {
                newController.cardsInPlay.push(card);
            }
            if(!newController.allCards) {
                throw new TypeError('New controller deck is not prepared');
            }
            newController.allCards.push(card);
            card.controller = newController;
            if(this.shootout && card instanceof DudeCard && card.isParticipating()) {
                if(this.shootout.isInLeaderPosse(card)) {
                    this.shootout.leaderPosse.removeFromPosse(card);
                    this.shootout.requireOpposingPosse().addToPosse(card);
                } else {
                    this.shootout.requireOpposingPosse().removeFromPosse(card);
                    this.shootout.leaderPosse.addToPosse(card);
                }
            }
            callback();
            this.raiseEvent('onCardTakenControl', { card: card });
        });
    }

    revertControl(card: DrawCard, controller: Player) {
        if(card.location !== 'play area') {
            return;
        }

        card.controller.removeCardFromPile(card);
        if(!controller) {
            card.controller = card.owner;
        } else {
            card.controller = controller;
        }
        card.controller.cardsInPlay.push(card);

        this.raiseEvent('onCardTakenControl', { card: card });
    }

    getShootoutLocationCard() {
        if(!this.shootout || !this.shootout.shootoutLocation) {
            return new NullCard();
        }
        const location = this.shootout.shootoutLocation;
        const locationCard = 'locationCard' in location ? location.locationCard : undefined;
        return locationCard || new NullCard();
    }

    getShootoutGameLocation() {
        if(!this.shootout) {
            return new NullLocation();
        }
        return this.shootout.shootoutLocation;
    }

    isParticipatingInShootout(card: DrawCard) {
        if(!this.shootout) {
            return false;
        }
        return this.shootout.isInShootout(card);
    }

    // context is used for job - AbilityContext
    startShootout(leader: DudeCard, mark: CardTarget, context?: {ability?: import('./types/shootouts.js').ShootoutJob & {isJob?: boolean}} | null) {
        if(!this.shootout) {
            let options = {};
            if(context?.ability?.isJob) {
                options = { isJob: true, jobAbility: context.ability };
            }
            this.shootout = new Shootout(this, this.currentPhase || '', leader, mark, options);
        } else {
            // TODO M2 info that shootout is already happening
            return;
        }
        this.currentPhase = PhaseNames.Shootout;
        this.queueStep(this.shootout);
    }

    endShootout(isCancel = false) {
        if(!this.shootout) {
            // TODO M2 info that shootout is not happening
            return;
        }
        this.shootout = null;
        if(isCancel) {
            this.pipeline.cancelStep();
        }
    }

    applyGameAction(actionType: import('./types/selectors.js').ActionNames | import('./types/selectors.js').ActionCombination, cards: DrawCard[], func: (cards: DrawCard[]) => unknown, options?: {force?: boolean}): void;
    applyGameAction(actionType: import('./types/selectors.js').ActionNames | import('./types/selectors.js').ActionCombination, cards: DrawCard, func: (card: DrawCard) => unknown, options?: {force?: boolean}): void;
    applyGameAction(actionType: import('./types/selectors.js').ActionNames | import('./types/selectors.js').ActionCombination, input: DrawCard | DrawCard[], func: (card: never) => unknown, options: {force?: boolean} = {}) {
        const cards: DrawCard[] = Array.isArray(input) ? input : [input];
        const wasArray = Array.isArray(input);
        const allowed = options.force ? cards : cards.filter(card => card.allowGameAction(actionType));

        if(allowed.length === 0) {
            return;
        }

        if(wasArray) {
            Reflect.apply(func, undefined, [allowed]);
        } else {
            Reflect.apply(func, undefined, [allowed[0]]);
        }
    }

    watch(socketId: string, user: EngineUser) {
        if(!this.allowSpectators) {
            return false;
        }

        this.playersAndSpectators[user.username] = new Spectator(socketId, user);
        this.addAlert('info', '{0} has joined the game as a spectator', user.username);

        return true;
    }

    join(socketId: string, user: EngineUser) {
        if(this.started || this.getPlayers().length === 2) {
            return false;
        }

        this.playersAndSpectators[user.username] = new Player(socketId, user, this.owner === user.username, this);

        return true;
    }

    isEmpty() {
        return Object.values(this.playersAndSpectators).every(player => {
            if(player.left || player.id === 'TBA') {
                return true;
            }

            if(!player.disconnectedAt) {
                return false;
            }

            const difference = moment().diff(moment(player.disconnectedAt), 'seconds');

            return difference > 30;
        });
    }

    leave(playerName: string) {
        const player = this.playersAndSpectators[playerName];

        if(!player) {
            return;
        }

        this.addAlert('info', '{0} has left the game', player);

        if(player.isSpectator() || !this.started) {
            delete this.playersAndSpectators[playerName];
        } else {
            player.left = true;

            if(!this.finishedAt) {
                this.finishedAt = new Date();
            }
        }
    }

    disconnect(playerName: string) {
        const player = this.playersAndSpectators[playerName];

        if(!player) {
            return;
        }

        this.addAlert('warning', '{0} has disconnected.  The game will wait up to 30 seconds for them to reconnect', player);

        if(player.isSpectator()) {
            delete this.playersAndSpectators[playerName];
        } else {
            player.disconnectedAt = new Date();
        }

        player.socket = undefined;
    }

    failedConnect(playerName: string) {
        const player = this.playersAndSpectators[playerName];

        if(!player || player.connectionSucceeded) {
            return;
        }

        if(player.isSpectator() || !this.started) {
            delete this.playersAndSpectators[playerName];
        } else {
            this.addAlert('danger', '{0} has failed to connect to the game', player);

            player.disconnectedAt = new Date();

            if(!this.finishedAt) {
                this.finishedAt = new Date();
            }
        }
    }

    reconnect(socket: import('../socket.js'), playerName: string) {
        const player = this.getPlayerByName(playerName);
        if(!player) {
            return;
        }

        player.id = socket.id;
        player.socket = socket;
        player.disconnectedAt = undefined;

        this.addAlert('info', '{0} has reconnected', player);
    }

    rematch() {
        if(!this.finishedAt) {
            this.finishedAt = new Date();
            this.winReason = 'rematch';
        }

        if(!this.router) {
            throw new TypeError('Game router is not configured');
        }
        this.router.rematch(this);
    }

    timeExpired() {
        this.emit('onTimeExpired');
    }

    activatePersistentEffects() {
        this.effectEngine.activatePersistentEffects();
    }

    continue() {
        this.pipeline.continue();
    }

    passToNextPlayer() {
        if(this.currentPhase === PhaseNames.HighNoon) {
            const step = this.pipeline.getCurrentStep();
            if(step && 'passToNextPlayer' in step && typeof step.passToNextPlayer === 'function') {
                step.passToNextPlayer();
            }
        }
    }

    /** @returns {'game'} */
    getGameElementType(): 'game' {
        return 'game';
    }

    getSaveState() {
        const players = this.getPlayers().map(player => {
            return {
                name: player.name,
                outfit: player.requireOutfit().title || player.getFaction(),
                legend: player.legend ? player.legend.title : undefined,
                standaloneDeckId: player.standaloneDeckId
            };
        });

        return {
            id: this.savedGameId,
            gameId: this.id,
            startedAt: this.startedAt,
            players: players,
            winner: this.winner ? this.winner.name : undefined,
            winReason: this.winReason,
            finishedAt: this.finishedAt,
            soloScore: this.soloScore
        };
    }

    getState(activePlayerName?: string) {
        const activePlayer = this.playersAndSpectators[activePlayerName || ''] || new AnonymousSpectator();
        const playerState: Record<string, ReturnType<Player['getState']>> = {};
        let shootoutState = null;

        if(this.started) {
            for(const player of this.getPlayers()) {
                playerState[player.name] = player.getState(activePlayer);
            }

            if(this.shootout) {
                shootoutState = this.shootout.getState();
            }

            this.timeLimit.checkForTimeLimitReached();

            return {
                id: this.id,
                name: this.name,
                owner: this.owner,
                players: playerState,
                messages: this.gameChat.messages,
                gameType: this.gameType,
                showHand: this.showHand,
                shootout: shootoutState,
                townsquare: this.townsquare.locationCard.getState(activePlayer),
                spectators: this.getSpectators().map(spectator => {
                    return {
                        id: spectator.id,
                        name: spectator.name
                    };
                }),
                started: this.started,
                createdAt: this.createdAt,
                winner: this.winner ? this.winner.name : undefined,
                cancelPromptUsed: this.cancelPromptUsed,
                round: this.round,
                useGameTimeLimit: this.useGameTimeLimit,
                gameTimeLimitStarted: this.timeLimit.timeLimitStarted,
                gameTimeLimitStartedAt: this.timeLimit.timeLimitStartedAt,
                gameTimeLimitTime: this.timeLimit.timeLimitInSeconds
            };
        }

        return this.getSummary(activePlayerName);
    }

    getSummary(activePlayerName?: string, options: {fullData?: boolean} = {}) {
        const playerSummaries: Record<string, {legend?: string; deck: {name?: string; selected?: boolean}; id: string | number; lobbyId?: string | number; left?: boolean; name: string; owner: boolean; user?: EngineUser | false}> = {};

        for(const player of this.getPlayers()) {
            let deck;
            if(player.left) {
                return;
            }

            if(activePlayerName === player.name && player.deck) {
                deck = { name: player.deck.name, selected: player.deck.selected };
            } else if(player.deck) {
                deck = { selected: player.deck.selected };
            } else {
                deck = {};
            }

            playerSummaries[player.name] = {
                legend: player.legend ? player.legend.code : undefined,
                deck: deck,
                id: player.id,
                lobbyId: player.lobbyId,
                left: player.left,
                name: player.name,
                owner: player.owner,
                user: options.fullData && player.user
            };
        }

        return {
            allowSpectators: this.allowSpectators,
            createdAt: this.createdAt,
            gameType: this.gameType,
            id: this.id,
            messages: this.gameChat.messages,
            name: this.name,
            owner: this.owner,
            players: playerSummaries,
            showHand: this.showHand,
            started: this.started,
            startedAt: this.startedAt,
            spectators: this.getSpectators().map(spectator => {
                return {
                    id: spectator.id,
                    lobbyId: spectator.lobbyId,
                    name: spectator.name
                };
            })
        };
    }

    determineWinnerAfterTimeLimitExpired() {

    }
}

export = Game;
