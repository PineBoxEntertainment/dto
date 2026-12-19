import type {PhaseCard, PhasePlayer, PhaseGame} from '../types/phases.js';
import Phase = require('./phase.js');
import SimpleStep = require('./simplestep.js');
import StartingPossePrompt = require('./setup/startingposseprompt.js');
import GrifterPrompt = require('./setup/grifterprompt.js');
import MathHelper = require('../MathHelper.js');

class SetupPhase<Card extends PhaseCard = PhaseCard, Player extends PhasePlayer<Card> = PhasePlayer<Card>,
    Game extends PhaseGame<Card, Player> = PhaseGame<Card, Player>> extends Phase<Card, Player, Game> {
    constructor(game: Game) {
        super(game, 'setup');
        this.initialise([
            new SimpleStep<Game, Player, Card>(game, () => this.announceOutfitAndLegend()),
            new SimpleStep<Game, Player, Card>(game, () => this.prepareDecks()),
            new SimpleStep<Game, Player, Card>(game, () => this.turnOnEffects()),
            new SimpleStep<Game, Player, Card>(game, () => this.drawStartingPosse()),
            new StartingPossePrompt(game),
            new SimpleStep<Game, Player, Card>(game, () => this.startGame()),
            new SimpleStep<Game, Player, Card>(game, () => this.announceSetupCards()),
            new SimpleStep<Game, Player, Card>(game, () => this.setInitialFirstPlayer()),
            new SimpleStep<Game, Player, Card>(game, () => game.raiseEvent('onSetupFinished')),
            new GrifterPrompt(game),
            new SimpleStep<Game, Player, Card>(game, () => game.activatePersistentEffects())
        ]);
    }

    announceOutfitAndLegend() {
        for(const player of this.game.getPlayers()) {
            this.game.addMessage('{0} announces they are playing with {1} with {2}', player, player.outfit, player.legend || 'no legend');
        }
    }

    prepareDecks() {
        this.game.gatherAllCards();
        this.game.raiseEvent('onDecksPrepared');
    }

    turnOnEffects() {
        for(const card of this.game.allCards) {
            card.applyAnyLocationPersistentEffects();

            if(card.getType() === 'legend' || card.getType() === 'outfit') {
                card.applyPersistentEffects();
            }
        }
    }

    drawStartingPosse() {
        for(const player of this.game.getPlayers()) {
            if(player.startingPosse === undefined) {
                throw new TypeError('Starting posse is not prepared');
            }
            player.drawCardsToHand(player.startingPosse);
        }
    }

    startGame() {
        for(const player of this.game.getPlayers()) {
            player.readyToStart = true;
            this.queueStep(new SimpleStep<Game, Player, Card>(this.game, () => player.shuffleDrawDeck()));
            this.queueStep(new SimpleStep<Game, Player, Card>(this.game, () => this.game.raiseEvent('onSetupDrawDeckShuffled', { player: player })));
            this.queueStep(new SimpleStep<Game, Player, Card>(this.game, () => player.drawCardsToHand(player.handSize)));
        }
    }

    announceSetupCards() {
        for(const player of this.game.getPlayers()) {
            const cards = [...player.cardsInPlay];
            const dudes = cards.filter(card => card.getType() === 'dude');
            this.game.addMessage('{0} has following starting dudes: {1}', player, dudes);
        }
    }

    setInitialFirstPlayer() {
        const players = this.game.getPlayers();
        const firstPlayer = players[MathHelper.randomInt(players.length)];
        this.game.setFirstPlayer(firstPlayer);
        this.game.addMessage('{0} has been set randomly as a starting player', firstPlayer);
    }
}

export = SetupPhase;
