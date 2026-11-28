import type { PipelineStep, StepResult, StepDebugInfo, PromptId, PromptMethod } from '../types/pipeline.js';

class BaseStep<Game = unknown, Player = unknown, Card = unknown, MenuArg = unknown>
implements PipelineStep<Player, Card, MenuArg> {
    constructor(public game: Game) {}
    continue(): StepResult {}
    onCardClicked(_player: Player, _card: Card): StepResult {
        return false;
    }
    onMenuCommand(_player: Player, _arg: MenuArg, _method?: PromptMethod, _promptId?: PromptId): StepResult {
        return false;
    }
    isCorrectPrompt(_promptId?: PromptId) {
        return true;
    }
    clearSelectedCards(_player: Player) {}
    getDebugInfo(): StepDebugInfo {
        return this.constructor.name;
    }
}
export = BaseStep;
