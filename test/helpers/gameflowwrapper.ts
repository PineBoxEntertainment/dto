import type Player = require('../../server/game/player.js');
import type DudeCard = require('../../server/game/dudecard.js');
/* global jasmine */

import range = require('lodash.range');

import Game = require('../../server/game/game.js');
import PlayerInteractionWrapper = require('./playerinteractionwrapper.js');
import Settings = require('../../server/settings.js');

class GameFlowWrapper {
    game: Game;
    allPlayers: PlayerInteractionWrapper[];
    playerToPlayerWrapperIndex: Map<Player, PlayerInteractionWrapper>;
    constructor(options: { numOfPlayers?: number } = {}) {
        const gameRouter = jasmine.createSpyObj('gameRouter', ['gameWon', 'handleError', 'playerLeft', 'rematch']);
        gameRouter.handleError.and.callFake((_game: unknown, error: unknown) => {
            throw error;
        });
        const details = {
            name: 'player1\'s game',
            id: '12345',
            owner: { username: 'player1' },
            savedGameId: '12345',
            players: this.generatePlayerDetails(options.numOfPlayers)
        };
        this.game = new Game(details, { router: gameRouter });
        this.game.started = true;

        this.allPlayers = this.game.getPlayers().map(player => new PlayerInteractionWrapper(this.game, player));
        this.playerToPlayerWrapperIndex = new Map(this.allPlayers.map(wrapper => [wrapper.player, wrapper]));
    }

    private requireShootout() {
        if(!this.game.shootout) {
            throw new Error('No shootout active');
        }
        return this.game.shootout;
    }

    private wrapperFor(player: Player | null | undefined) {
        const wrapper = player && this.playerToPlayerWrapperIndex.get(player);
        if(!wrapper) {
            throw new Error('Player is not part of this fixture');
        }
        return wrapper;
    }

    setFirstPlayer(firstPlayerName: string) {
        for(const playerWrapper of this.allPlayers) {
            playerWrapper.player.firstPlayer = playerWrapper.player.name === firstPlayerName;
        }
    }

    generatePlayerDetails(numOfPlayers = 1) {
        return Object.fromEntries(range(1, numOfPlayers + 1).map(i => {
            return [`player${i}`, { id: i.toString(), user: Settings.getUserWithDefaultsSet({ username: `player${i}` }) }];
        }));
    }

    eachPlayerInFirstPlayerOrder(handler: (player: PlayerInteractionWrapper) => unknown) {
        const players = this.game.getPlayersInFirstPlayerOrder();
        const playersInOrder = players.map(player => this.wrapperFor(player));

        for(const player of playersInOrder) {
            handler(player);
        }
    }

    eachPlayerInShootoutLoseWinOrder(handler: (player: PlayerInteractionWrapper) => unknown) {
        this.guardCurrentPhase('shootout');
        const players = this.requireShootout().shootoutLoseWinOrder.map(playerName => this.game.getPlayerByName(playerName));
        const playersInOrder = players.map(player => this.wrapperFor(player));

        for(const player of playersInOrder) {
            handler(player);
        }
    }

    startGame() {
        this.game.initialise();
    }

    keepStartingPosse() {
        for(const player of this.allPlayers) {
            player.clickPrompt('Done');
        }
    }

    drawStartingPosse() {
        for(const player of this.allPlayers) {
            player.drawCardsToHand(player.startingPosse);
        }
    }

    guardCurrentPhase(phase: string) {
        if(this.game.currentPhase !== phase) {
            throw new Error(`Expected to be in the ${phase} phase but actually was ${this.game.currentPhase}`);
        }
    }

    guardCurrentPlayWindow(playWindowName: string) {
        if(!this.game.currentPlayWindow || this.game.currentPlayWindow.name !== playWindowName) {
            throw new Error(`Expected to be in the ${playWindowName} play window but actually was ${this.game.currentPlayWindow?.name}`);
        }
    }

    completeSetupPhase() {
        this.guardCurrentPhase('setup');
        this.keepStartingPosse();
    }

    completeHighNoonPhase() {
        this.guardCurrentPhase('high noon');
        this.eachPlayerInFirstPlayerOrder(player => player.clickPrompt('Pass'));
    }

    doneHighNoonPhase(player: PlayerInteractionWrapper) {
        this.guardCurrentPhase('high noon');
        player.clickPrompt('Done');
    }

    completeGamblingPhase() {
        this.guardCurrentPhase('gambling');
        this.allPlayers.forEach(player => player.clickPrompt('Ready'));
        while(this.game.currentPlayWindow && this.game.currentPlayWindow.name === 'gambling') {
            this.wrapperFor(this.game.currentPlayWindow.currentPlayer).clickPrompt('Pass');
        }
    }

    completeProductionPhase() {
        this.guardCurrentPhase('production');
    }

    completeUpkeepPhase() {
        if(this.game.currentPhase !== 'upkeep') {
            return;
        }
        const promptedPlayer = this.allPlayers.find(player => player.hasPromptButton('Done'));
        if(!promptedPlayer) {
            throw new Error('No upkeep player prompted');
        }
        promptedPlayer.clickPrompt('Done');
        this.allPlayers.forEach(player => {
            if(player.hasPromptButton('Done')) {
                player.clickPrompt('Done');
            }
        });
    }

    completeSundownPhase() {
        this.guardCurrentPhase('sundown');
        this.allPlayers.forEach(player => player.clickPrompt('Done'));
    }

    completeShootoutPlaysStep() {
        this.guardCurrentPhase('shootout');
        this.guardCurrentPlayWindow('shootout plays');
        this.eachPlayerInFirstPlayerOrder(player => {
            if(this.game.shootout) {
                player.clickPrompt('Pass');
            }
        });
    }

    doneShootoutPlaysStep(player: PlayerInteractionWrapper) {
        this.guardCurrentPhase('shootout');
        this.guardCurrentPlayWindow('shootout plays');
        player.clickPrompt('Done');
    }

    completeShootoutDrawStep() {
        this.guardCurrentPhase('shootout');
        this.allPlayers.forEach(player => {
            player.prepareHand();
            player.clickPrompt('Ready');
        });
    }

    completeShootoutResolutionStep() {
        this.guardCurrentPhase('shootout');
        this.guardCurrentPlayWindow('shootout resolution');
        this.eachPlayerInFirstPlayerOrder(player => player.clickPrompt('Pass'));
    }

    doneShootoutResolutionStep(player: PlayerInteractionWrapper) {
        this.guardCurrentPhase('shootout');
        this.guardCurrentPlayWindow('shootout resolution');
        player.clickPrompt('Done');
    }

    completeTakeYerLumpsStep() {
        this.guardCurrentPhase('shootout');
        this.eachPlayerInShootoutLoseWinOrder(player => {
            if(player.hasPromptButton('Ace')) {
                player.clickPrompt('Done');
            }
        });
    }

    removeFromPosse(card: DudeCard) {
        if(this.game.shootout) {
            this.game.shootout.removeFromPosse(card);
        }
    }

    skipToHighNoonPhase(skipSetup = true) {
        if(skipSetup) {
            this.completeSetupPhase();
        }
        this.completeGamblingPhase();
        this.setFirstPlayer('player1');
        this.completeUpkeepPhase();
    }

    getPromptedPlayer(title: string) {
        const promptedPlayer = this.allPlayers.find(p => p.hasPrompt(title));

        if(!promptedPlayer) {
            const promptString = this.allPlayers.map(player => player.name + ': ' + player.formatPrompt()).join('\n\n');
            throw new Error(`No players are being prompted with "${title}". Current prompts are:\n\n${promptString}`);
        }

        return promptedPlayer;
    }

    selectFirstPlayer(player: PlayerInteractionWrapper) {
        const promptedPlayer = this.getPromptedPlayer('Select first player');
        promptedPlayer.clickPrompt(player.name);
    }
}

export = GameFlowWrapper;
