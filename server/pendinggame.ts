import { v1 as uuid } from 'uuid';
import crypto = require('node:crypto');
import logger = require('./log.js');
import GameChat = require('./game/gamechat.js');
import type User = require('./models/User.js');
import type { PendingGameDetails, PendingParticipant, PendingAutomaton } from './types/pendinggame.js';
import type { CardReference, EventData, RestrictedListData } from './types/cards.js';
import type { DeckData } from './types/deck.js';
import type { UserDetails } from './types/user.js';
import type { GameNode, PlayerSummaryDto, ChatMessageDto } from './types/protocol.js';

class PendingGame {
    owner: User;
    players: Record<string, PendingParticipant>;
    spectators: Record<string, PendingParticipant>;
    id: string;
    name: string;
    event: EventData;
    restrictedList?: RestrictedListData;
    allowSpectators?: boolean;
    showHand?: boolean;
    gameType?: string;
    createdAt: Date;
    gameChat: {
        messages: (Omit<ChatMessageDto, 'date'> & { date: Date })[];
        addMessage(message: string, ...args: unknown[]): void;
    };
    useGameTimeLimit?: boolean;
    gameTimeLimit?: number | string;
    soloPlayer?: PendingAutomaton;
    password?: string;
    node?: GameNode;
    started?: boolean;
    rematch?: boolean;
    constructor(owner: User, details: PendingGameDetails) {
        this.owner = owner;
        this.players = {};
        this.spectators = {};
        this.id = uuid();
        this.name = details.name;
        this.event = details.event || { _id: 'none' };
        this.restrictedList = details.restrictedList;
        this.allowSpectators = details.spectators;
        this.showHand = details.showHand;
        this.gameType = details.gameType;
        this.createdAt = new Date();
        this.gameChat = new GameChat();
        this.useGameTimeLimit = details.useGameTimeLimit;
        this.gameTimeLimit = details.gameTimeLimit;
    }

    // Getters
    getPlayersAndSpectators() {
        return Object.assign({}, this.players, this.spectators);
    }

    getPlayers() {
        return this.players;
    }

    getSpectators() {
        return Object.values(this.spectators);
    }

    getPlayerOrSpectator(playerName: string): PendingParticipant | undefined {
        return this.getPlayersAndSpectators()[playerName];
    }

    getPlayerByName(playerName: string): PendingParticipant | undefined {
        return this.players[playerName];
    }

    getSaveState() {
        var players = Object.values(this.getPlayers()).map( player => {
            if(!player.outfit?.cardData.title) { throw new Error('Cannot save a pending game without outfit data'); }
            return {
                legend: player.legend ? player.legend.cardData.title : undefined,
                outfit: player.outfit.cardData.title,
                name: player.name
            };
        });

        return {
            gameId: this.id,
            gameType: this.gameType,
            players: players,
            startedAt: this.createdAt
        };
    }

    // Helpers
    setupOutfit(player: PendingParticipant | PendingAutomaton, outfit: CardReference) {
        player.outfit = { cardData: outfit };
        player.outfit.cardData.code = outfit.code;
        player.outfit.cardData.type_code = 'outfit';
    }

    setupLegend(player: PendingParticipant | PendingAutomaton, legend?: CardReference | null) {
        if(!legend) {
            return;
        }

        player.legend = { cardData: legend };
    }

    // Actions
    addMessage(message: string, ...args: unknown[]) {
        this.gameChat.addMessage(message, ...args);
    }

    addPlayer(id: string, user: User) {
        if(!user) {
            logger.error('Tried to add a player to a game that did not have a user object');
            return;
        }

        this.players[user.username] = {
            id: id,
            name: user.username,
            user: user,
            owner: this.owner.username === user.username
        };
    }

    addSoloPlayer() {
        let user: PendingAutomaton['user'] = {
            username: 'POST-A-TRON',
            settings: {},
            forSoloPlayer: true
        };
        this.soloPlayer = {
            name: user.username,
            user: user,
            isAutomaton: true
        };
    }

    addSpectator(id: string, user: User) {
        this.spectators[user.username] = {
            id: id,
            name: user.username,
            user: user
        };
    }

    newGame(id: string, user: User, password?: string) {
        if(password) {
            this.password = crypto.createHash('md5').update(password).digest('hex');
        }

        this.addPlayer(id, user);
        if(this.gameType === 'solo') {
            this.addSoloPlayer();
        }
    }

    isUserBlocked(user: User) {
        return this.owner.blockList.includes(user.username.toLowerCase());
    }

    join(id: string, user: User, password?: string | null) {
        if(Object.keys(this.players).length === 2 || this.started) {
            return;
        }

        if(this.isUserBlocked(user)) {
            return;
        }

        if(this.password) {
            if(!password || crypto.createHash('md5').update(password).digest('hex') !== this.password) {
                return 'Incorrect game password';
            }
        }

        this.addPlayer(id, user);
        this.addMessage('{0} has joined the game', user.username);
    }

    watch(id: string, user: User, password?: string | null, callback?: (error: Error) => void) {
        if(!this.allowSpectators) {
            callback?.(new Error('Join not permitted'));
            return 'Join not permitted';
        }

        if(this.isUserBlocked(user)) {
            return;
        }

        if(this.password) {
            if(!password || crypto.createHash('md5').update(password).digest('hex') !== this.password) {
                return 'Incorrect game password';
            }
        }

        this.addSpectator(id, user);
        this.addMessage('{0} has joined the game as a spectator', user.username);
    }

    leave(playerName: string) {
        var player = this.getPlayerOrSpectator(playerName);
        if(!player) {
            return;
        }

        if(!this.started) {
            this.addMessage('{0} has left the game', playerName);
        }

        if(this.players[playerName]) {
            if(this.started) {
                this.players[playerName].left = true;
            } else {
                this.removeAndResetOwner(playerName);

                delete this.players[playerName];
            }
        }

        if(this.spectators[playerName]) {
            delete this.spectators[playerName];
        }
    }

    disconnect(playerName: string) {
        var player = this.getPlayerOrSpectator(playerName);
        if(!player) {
            return;
        }

        if(!this.started) {
            this.addMessage('{0} has disconnected', playerName);
        }

        if(this.players[playerName]) {
            if(!this.started) {
                this.removeAndResetOwner(playerName);

                delete this.players[playerName];
            }
        } else {
            delete this.spectators[playerName];
        }
    }

    chat(playerName: string, message: string) {
        var player = this.getPlayerOrSpectator(playerName);
        if(!player) {
            return;
        }

        player.argType = 'player';

        this.addMessage('{0} {1}', player, message);
    }

    selectDeck(playerName: string, deck: DeckData, forSolo?: boolean | null) {
        var player: PendingParticipant | PendingAutomaton | undefined = this.getPlayerByName(playerName);
        if(forSolo) {
            player = this.soloPlayer;
        }
        if(!player) {
            return;
        }

        if(player.deck) {
            player.deck.selected = false;
        }

        player.deck = deck;
        player.deck.selected = true;

        this.setupOutfit(player, deck.outfit);
        this.setupLegend(player, deck.legend);
    }

    // interrogators
    isEmpty() {
        return !Object.values(this.getPlayersAndSpectators()).some( player => this.hasActivePlayer(player.name));
    }

    isOwner(playerName: string) {
        var player = this.players[playerName];

        if(!player || !player.owner) {
            return false;
        }

        return true;
    }

    removeAndResetOwner(playerName: string) {
        if(this.isOwner(playerName)) {
            let otherPlayer = Object.values(this.players).find( player => player.name !== playerName);
            if(otherPlayer) {
                this.owner = otherPlayer.user;
                otherPlayer.owner = true;
            }
        }
    }

    isVisibleFor(user?: User) {
        if(!user) {
            return true;
        }

        let players = Object.values(this.players);
        return !this.owner.hasUserBlocked(user) && !user.hasUserBlocked(this.owner) && players.every(player => !player.user.hasUserBlocked(user));
    }

    hasActivePlayer(playerName: string) {
        return this.players[playerName] && !this.players[playerName].left && !this.players[playerName].disconnected || !!this.spectators[playerName];
    }

    // Summary
    getSummary(activePlayer?: string) {
        var playerSummaries: Record<string, PlayerSummaryDto> = {};
        var playersInGame = Object.values(this.players).filter( player => !player.left);

        playersInGame.forEach( player => {
            var deck = undefined;

            if(activePlayer === player.name && player.deck) {
                deck = { name: player.deck.name, selected: player.deck.selected, status: player.deck.status };
            } else if(player.deck) {
                deck = { selected: player.deck.selected, status: player.deck.status };
            } else {
                deck = {};
            }

            playerSummaries[player.name] = {
                legend: this.started && player.legend ? player.legend.cardData.code : undefined,
                deck: activePlayer ? deck : {},
                outfit: this.started && player.outfit ? player.outfit.cardData.code : undefined,
                id: player.id,
                left: player.left,
                name: player.name,
                owner: player.owner,
                role: player.user.role,
                settings: undefined
            };
        });

        return {
            allowSpectators: this.allowSpectators,
            createdAt: this.createdAt,
            gameType: this.gameType,
            event: this.event,
            id: this.id,
            messages: activePlayer ? this.gameChat.messages : undefined,
            name: this.name,
            needsPassword: !!this.password,
            node: this.node ? this.node.identity : undefined,
            owner: this.owner.username,
            players: playerSummaries,
            restrictedList: this.restrictedList,
            showHand: this.showHand,
            soloPlayer: this.soloPlayer,
            started: this.started,
            spectators: Object.values(this.spectators).map( spectator => {
                return {
                    id: spectator.id,
                    name: spectator.name,
                    settings: spectator.settings
                };
            }),
            useGameTimeLimit: this.useGameTimeLimit,
            gameTimeLimit: this.gameTimeLimit
        };
    }

    getStartGameDetails() {
        const players: Record<string, Omit<PendingParticipant, 'user'> & { user: UserDetails }> = {};

        for(let playerDetails of Object.values(this.players)) {
            const {name, user, ...rest} = playerDetails;
            players[name] = {
                name,
                user: user.getDetails(),
                ...rest
            };
        }

        const spectators: Record<string, Omit<PendingParticipant, 'user'> & { user: UserDetails }> = {};
        for(let spectatorDetails of Object.values(this.spectators)) {
            const {name, user, ...rest} = spectatorDetails;
            spectators[name] = {
                name,
                user: user.getDetails(),
                ...rest
            };
        }

        return {
            allowSpectators: this.allowSpectators,
            createdAt: this.createdAt,
            event: this.event,
            gameType: this.gameType,
            id: this.id,
            name: this.name,
            owner: this.owner.getDetails(),
            password: this.password,
            rematch: this.rematch,
            players,
            restrictedList: this.restrictedList,
            showHand: this.showHand,
            soloPlayer: this.soloPlayer,
            spectators,
            useGameTimeLimit: this.useGameTimeLimit,
            gameTimeLimit: this.gameTimeLimit
        };
    }
}

export = PendingGame;
