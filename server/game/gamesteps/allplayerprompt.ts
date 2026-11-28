import UiPrompt = require('./uiprompt.js');
import type { PromptPlayer, UiPromptGame } from '../types/prompts.js';

class AllPlayerPrompt<Card = unknown, Player extends PromptPlayer<Card> = PromptPlayer<Card>, Game extends UiPromptGame<Player> = UiPromptGame<Player>> extends UiPrompt<Card, Player, Game> {
    activeCondition(player: Player) {
        return !this.completionCondition(player);
    }

    completionCondition(_player: Player): boolean | undefined {
        return false;
    }

    isComplete() {
        return this.game.getPlayers().every(player => {
            return this.completionCondition(player);
        });
    }
}

export = AllPlayerPrompt;
