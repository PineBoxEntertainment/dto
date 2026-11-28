import BaseStep = require('./basestep.js');
import uuid = require('uuid');
import type { PromptData, PromptPlayer, UiPromptGame } from '../types/prompts.js';
import type { PromptId } from '../types/pipeline.js';

class UiPrompt<Card = unknown, Player extends PromptPlayer<Card> = PromptPlayer<Card>, Game extends UiPromptGame<Player> = UiPromptGame<Player>, MenuArg = unknown> extends BaseStep<Game, Player, Card, MenuArg> {
    completed: boolean;
    soloCompleted: boolean;
    promptId: string;
    constructor(game: Game) {
        super(game);
        this.completed = false;
        this.soloCompleted = !this.game.isSolo();
        this.promptId = uuid.v1();
    }

    isComplete() {
        return this.completed;
    }

    complete() {
        this.completed = true;
    }

    setPrompt() {
        for(const player of this.game.getPlayers(false)) {
            if(this.activeCondition(player)) {
                player.setPrompt(this.addDefaultCommandToButtons(this.activePrompt(player)));
            } else {
                player.setPrompt(this.addDefaultCommandToButtons(this.waitingPrompt(player)));
            }
        }
    }

    activeCondition(_player: Player): boolean | undefined {
        return true;
    }

    activePrompt(_player?: Player): PromptData<Card> | undefined {
        return undefined;
    }

    addDefaultCommandToButtons(original: PromptData<Card> | undefined): PromptData<Card> {
        const prompt = Object.assign({}, original);
        if(prompt.buttons) {
            for(const button of prompt.buttons) {
                button.command = button.command || 'menuButton';
                button.promptId = this.promptId;
            }
        }

        if(prompt.controls) {
            for(const control of prompt.controls) {
                control.promptId = this.promptId;
            }
        }

        return prompt;
    }

    waitingPrompt(_player?: Player): PromptData<Card> {
        return { menuTitle: 'Waiting for opponent' };
    }

    continue(): import('../types/pipeline.js').StepResult {
        if(this.game.isSolo() && this.canHandleSolo()) {
            this.handleSolo();
            this.soloCompleted = true;
        }
        const completed = this.isComplete();

        if(completed) {
            this.clearPrompts();
            this.onCompleted();
        } else {
            this.setPrompt();
        }

        return completed;
    }

    clearPrompts() {
        for(const player of this.game.getPlayers(false)) {
            player.cancelPrompt();
        }
    }

    isCorrectPrompt(promptId?: PromptId) {
        if(!promptId) {
            return false;
        }

        return promptId.toLowerCase() === this.promptId.toLowerCase();
    }

    canHandleSolo(): boolean | undefined {
        return !this.soloCompleted;
    }

    /**
     * Handler that will be called to handle Automaton.
     */
    handleSolo() {
    }

    /**
     * Handler that will be called once isComplete() returns true.
     */
    onCompleted() {
    }
}

export = UiPrompt;
