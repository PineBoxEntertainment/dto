import BaseStep = require('./basestep.js');
import type { StepResult } from '../types/pipeline.js';

class SimpleStep<Game = unknown, Player = unknown, Card = unknown, MenuArg = unknown>
    extends BaseStep<Game, Player, Card, MenuArg> {
    constructor(game: Game, readonly continueFunc: () => StepResult) {
        super(game);
    }
    continue() {
        return this.continueFunc();
    }
    getDebugInfo() {
        return { SimpleStep: this.continueFunc.toString() };
    }
}
export = SimpleStep;
