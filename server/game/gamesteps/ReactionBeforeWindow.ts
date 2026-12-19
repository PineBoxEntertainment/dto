import BaseStep = require('./basestep');
import type { EventNode, EventWindowGame, TriggeredAbilityType } from '../types/events';
import type { QueuedStep, StepResult, PromptMethod, PromptId } from '../types/pipeline';
import GamePipeline = require('../gamepipeline');
import SimpleStep = require('./simplestep');

//Comprehensive Rules React Priorities
// 1) Traits with "instead"
// 2) Reacts with "instead"
// 3) Other traits
// 4) Other reacts
class ReactionBeforeWindow<Player = unknown, Card = unknown, MenuArg = unknown> extends BaseStep<EventWindowGame, Player, Card, MenuArg> {
    event: EventNode;
    pipeline: GamePipeline<Player, Card, MenuArg>;
    postHandlerFunc: () => StepResult;
    constructor(game: EventWindowGame, event: EventNode, postHandlerFunc: () => StepResult = () => true) {
        super(game);

        this.event = event;
        this.pipeline = new GamePipeline<Player, Card, MenuArg>();
        this.pipeline.initialise([
            new SimpleStep(game, () => this.executeBeforeHandlers()),
            new SimpleStep(game, () => this.openAbilityWindow('traitbeforereaction')), // Traits with "instead" go here
            new SimpleStep(game, () => this.openAbilityWindow('beforereaction')), // Reacts with "instead" go here
            new SimpleStep(game, () => this.executeHandler()),
            new SimpleStep(game, () => this.openWindowForAttachedEvents()),
            new SimpleStep(game, () => this.executePostHandler())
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

    executeHandler() {
        if(this.event.cancelled) {
            return;
        }

        this.event.executeHandler();
    }

    openWindowForAttachedEvents() {
        if(this.event.cancelled) {
            return;
        }

        this.game.openReactionBeforeWindowForAttachedEvents(this.event);
    }

    executePostHandler() {
        if(this.event.cancelled) {
            return;
        }

        this.event.executePostHandler();
        this.postHandlerFunc();
    }

    executeBeforeHandlers() {
        // Wrapper events have no name; preserve the legacy property lookup.
        const eventName = String(this.event.name);
        const handlers = this.game.beforeEventHandlers[eventName];
        if(handlers && handlers.length > 0) {
            handlers.forEach(handler => {
                if(!handler.toRemove && handler.condition(this.event)) {
                    handler.handler(this.event);
                    if(handler.useOnce) {
                        handler.toRemove = true;
                    }
                }
            });
            this.game.beforeEventHandlers[eventName] = handlers.filter(handler => !handler.toRemove);
        }
    }
}

export = ReactionBeforeWindow;
