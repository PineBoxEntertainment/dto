import GameAction = require('./GameAction.js');
import AbilityChoicePrompt = require('../gamesteps/AbilityChoicePrompt.js');
import type { AbilityChoice, AbilityChoiceGame } from '../types/resolution.js';
import type { PromptSource } from '../types/prompts.js';

interface ChoiceContext {
    game: AbilityChoiceGame<unknown, unknown>;
    player: unknown;
    source?: PromptSource | null;
}
function requireSource<Context extends ChoiceContext>(context: Context): asserts context is Context & {source: PromptSource} {
    if(!context.source) {
        throw new TypeError('Ability choice requires a source');
    }
}
class ChooseGameAction<Context extends ChoiceContext = ChoiceContext> extends GameAction<Context> {
    choices: AbilityChoice<Context>[];
    constructor(choices: Record<string, (context: Context) => unknown>) {
        super('choose');
        this.choices = this.createChoices(choices);
    }
    createChoices(definition: Record<string, (context: Context) => unknown>): AbilityChoice<Context>[] {
        return Object.entries(definition).map(([text, handler]) => ({text, handler}));
    }
    allow() {
        return this.choices.length > 0;
    }
    createEvent(context: Context) {
        return this.event('onChoose', {}, () => {
            if(this.choices.length === 1) {
                this.choices[0].handler(context);
                return;
            }
            requireSource(context);
            context.game.queueStep(new AbilityChoicePrompt<unknown, unknown, Context & {source: PromptSource}>(context.game, context, this.choices));
        });
    }
}
export = ChooseGameAction;
