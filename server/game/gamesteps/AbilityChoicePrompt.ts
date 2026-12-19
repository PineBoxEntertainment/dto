import BaseStep = require('./basestep.js');
import type { AbilityChoice, AbilityChoiceContext, AbilityChoiceGame } from '../types/resolution.js';
import type { PromptButton, PromptSource } from '../types/prompts.js';

class AbilityChoicePrompt<Card = unknown, Player = unknown, Context extends AbilityChoiceContext<Player> = AbilityChoiceContext<Player>,
    Game extends AbilityChoiceGame<Card, Player> = AbilityChoiceGame<Card, Player>> extends BaseStep<Game, Player, Card> {
    // The legacy prompt uses this optional field as its menu source; it does
    // not initialize it from context.source. Preserve that existing behavior.
    declare card?: PromptSource;
    constructor(game: Game, public context: Context, public choices: AbilityChoice<Context>[]) {
        super(game);
    }
    continue() {
        const buttons: PromptButton<Card>[] = this.choices.map(choice => ({ text: choice.text, arg: choice.text, method: 'chooseAbilityChoice' }));
        buttons.push({text: 'Done', method: 'skipResolution'});
        this.game.promptWithMenu(this.context.player, this, {
            activePrompt: {menuTitle: `Choose ability for ${this.context.source.title}`, buttons}, source: this.card
        });
    }
    chooseAbilityChoice(_player: Player, choiceText: string) {
        const choice = this.choices.find(choice => choice.text === choiceText);
        if(choice) {
            choice.handler(this.context);
        }
        return true;
    }
    skipResolution() {
        this.game.addAlert('danger', '{0} cancels the resolution of {1} (costs were still paid)', this.context.player, this.context.source);
        return true;
    }
}
export = AbilityChoicePrompt;
