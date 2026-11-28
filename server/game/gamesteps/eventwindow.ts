import BaseStep = require('./basestep');
import type { EventNode, EventWindowGame, TriggeredAbilityType } from '../types/events';
import type { QueuedStep, StepResult, PromptMethod, PromptId } from '../types/pipeline';
import GamePipeline = require('../gamepipeline');
import SimpleStep = require('./simplestep');
import ReactionBeforeWindow = require('./ReactionBeforeWindow');

class EventWindow<Player = unknown, Card = unknown, MenuArg = unknown> extends BaseStep<EventWindowGame, Player, Card, MenuArg> {
    event: EventNode;
    pipeline: GamePipeline<Player, Card, MenuArg>;
    postHandlerFunc: () => StepResult;
    constructor(game: EventWindowGame, event: EventNode, postHandlerFunc: () => StepResult = () => true) {
        super(game);

        this.event = event;
        this.pipeline = new GamePipeline<Player, Card, MenuArg>();
        this.pipeline.initialise([
            new ReactionBeforeWindow<Player, Card, MenuArg>(game, event, postHandlerFunc),
            new SimpleStep(game, () => this.emitBaseEvent()),
            new SimpleStep(game, () => this.openAbilityWindow('traitreaction')),
            new SimpleStep(game, () => this.openAbilityWindow('reaction')),
            new SimpleStep(game, () => this.postHandlerFunc())
        ]);
        this.postHandlerFunc = postHandlerFunc;
    }

    queueStep(step: QueuedStep<Player, Card, MenuArg>): void {
        this.pipeline.queueStep(step);
    }

    isComplete() {
        return this.pipeline.length === 0;
    }

    onCardClicked(player: Player, card: Card): boolean {
        return this.pipeline.handleCardClicked(player, card);
    }

    onMenuCommand(player: Player, arg: MenuArg, method?: PromptMethod, promptId?: PromptId): boolean {
        return this.pipeline.handleMenuCommand(player, arg, method, promptId);
    }

    cancelStep() {
        this.pipeline.cancelStep();
    }

    continue() {
        return this.pipeline.continue();
    }

    openAbilityWindow(abilityType: TriggeredAbilityType): void {
        if(this.event.cancelled) {
            return;
        }

        this.game.openAbilityWindow({
            abilityType: abilityType,
            event: this.event
        });
    }

    emitBaseEvent() {
        if(this.event.cancelled) {
            return;
        }

        this.event.emitTo(this.game);
    }
}

export = EventWindow;
