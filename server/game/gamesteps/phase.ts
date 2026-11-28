import type {PhaseCard, PhasePlayer, PhaseGame, PhaseIdentifier} from '../types/phases.js';
import type {QueuedStep, PromptMethod, PromptId} from '../types/pipeline.js';
import BaseStep = require('./basestep.js');
import GamePipeline = require('../gamepipeline.js');
import SimpleStep = require('./simplestep.js');

class Phase<Card extends PhaseCard = PhaseCard, Player extends PhasePlayer<Card> = PhasePlayer<Card>,
    Game extends PhaseGame<Card, Player> = PhaseGame<Card, Player>> extends BaseStep<Game, Player, Card> {
    name: PhaseIdentifier;
    pipeline: GamePipeline<Player, Card>;
    constructor(game: Game, name: PhaseIdentifier) {
        super(game);
        this.name = name;
        this.pipeline = new GamePipeline<Player, Card>();
    }

    initialise(steps: QueuedStep<Player, Card>[]) {
        var startStep = new SimpleStep<Game, Player, Card>(this.game, () => this.startPhase());
        var endStep = new SimpleStep<Game, Player, Card>(this.game, () => this.endPhase());
        this.pipeline.initialise([startStep, ...steps, endStep]);
    }

    queueStep(step: QueuedStep<Player, Card>) {
        this.pipeline.queueStep(step);
    }

    isComplete() {
        return this.pipeline.length === 0;
    }

    onCardClicked(player: Player, card: Card) {
        return this.pipeline.handleCardClicked(player, card);
    }

    onMenuCommand(player: Player, arg: unknown, method?: PromptMethod, promptId?: PromptId) {
        return this.pipeline.handleMenuCommand(player, arg, method, promptId);
    }

    clearSelectedCards(player: Player) {
        this.pipeline.clearSelectedCards(player);
    }

    cancelStep() {
        this.pipeline.cancelStep();
    }

    continue() {
        return this.game.isPhaseSkipped(this.name) || this.pipeline.continue();
    }

    startPhase() {
        this.game.currentPhase = this.name;
        for(const player of this.game.getPlayers()) {
            player.phase = this.name;
        }

        this.game.raiseEvent('onPhaseStarted', { phase: this.name });
        this.game.addAlert('phasestart', '{0} phase', this.name);
    }

    endPhase() {
        this.game.raiseEvent('onPhaseEnded', { phase: this.name });
        this.game.currentPhase = '';
        for(const player of this.game.getPlayers()) {
            player.phase = '';
        }

        this.game.raiseEvent('onAtEndOfPhase', { phase: this.name });
    }
}

export = Phase;
