import type { PipelineStep, QueuedStep, PipelineDebugInfo, StepDebugInfo, PromptMethod, PromptId } from './types/pipeline';

class GamePipeline<Player = unknown, Card = unknown, MenuArg = unknown> {
    pipeline: QueuedStep<Player, Card, MenuArg>[];
    queue: QueuedStep<Player, Card, MenuArg>[];
    constructor() {
        this.pipeline = [];
        this.queue = [];
    }

    initialise(steps: QueuedStep<Player, Card, MenuArg> | QueuedStep<Player, Card, MenuArg>[]): void {
        if(!Array.isArray(steps)) {
            steps = [steps];
        }

        this.pipeline = steps;
    }

    get length() {
        return this.pipeline.length;
    }

    getCurrentStep(): PipelineStep<Player, Card, MenuArg> | undefined {
        const step = this.pipeline[0];

        if(typeof (step) === 'function') {
            const createdStep = step();
            this.pipeline[0] = createdStep;
            return createdStep;
        }

        return step;
    }

    queueStep(step: QueuedStep<Player, Card, MenuArg>): void {
        if(this.pipeline.length === 0) {
            this.pipeline.unshift(step);
        } else {
            const currentStep = this.getCurrentStep();
            if(currentStep?.queueStep) {
                currentStep.queueStep(step);
            } else {
                this.queue.push(step);
            }
        }
    }

    clear() {
        this.cancelStep();
        this.pipeline = [];
        this.queue = [];
    }

    cancelStep() {
        if(this.pipeline.length === 0) {
            return;
        }

        const step = this.getCurrentStep();

        if(step?.cancelStep && step.isComplete) {
            step.cancelStep();
            if(!step.isComplete()) {
                return;
            }
        }

        this.pipeline.shift();
    }

    clearSelectedCards(player: Player): void {
        if(this.pipeline.length > 0) {
            const step = this.getCurrentStep();
            step?.clearSelectedCards(player);
        }
    }

    handleCardClicked(player: Player, card: Card): boolean {
        if(this.pipeline.length > 0) {
            const step = this.getCurrentStep();
            if(step && step.onCardClicked(player, card) !== false) {
                return true;
            }
        }

        return false;
    }

    handleMenuCommand(player: Player, arg: MenuArg, method?: PromptMethod, promptId?: PromptId): boolean {
        if(this.pipeline.length > 0) {
            const step = this.getCurrentStep();

            if(!step || !step.isCorrectPrompt(promptId)) {
                return false;
            }

            if(step.onMenuCommand(player, arg, method, promptId) !== false) {
                return true;
            }
        }

        return false;
    }

    continue(): boolean {
        if(this.queue.length > 0) {
            this.pipeline = this.queue.concat(this.pipeline);
            this.queue = [];
        }

        while(this.pipeline.length > 0) {
            const currentStep = this.getCurrentStep();

            // Explicitly check for a return of false - if no return values is
            // defined then just continue to the next step.
            if(currentStep && currentStep.continue() === false) {
                if(this.queue.length === 0) {
                    return false;
                }
            } else {
                this.pipeline = this.pipeline.slice(1);
            }
            this.pipeline = this.queue.concat(this.pipeline);
            this.queue = [];
        }
        return true;
    }

    getDebugInfo(): PipelineDebugInfo {
        return {
            pipeline: this.pipeline.map(step => this.getDebugInfoForStep(step)),
            queue: this.queue.map(step => this.getDebugInfoForStep(step))
        };
    }

    getDebugInfoForStep(step: QueuedStep<Player, Card, MenuArg>): StepDebugInfo {
        const name = step.constructor.name;
        if(typeof step === 'function') {
            return step.toString();
        }

        if(step.pipeline) {
            const result: { [name: string]: PipelineDebugInfo } = {};
            result[name] = step.pipeline.getDebugInfo();
            return result;
        }

        if(step.getDebugInfo) {
            return step.getDebugInfo();
        }

        return name;
    }
}

export = GamePipeline;
