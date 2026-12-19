import type {RoundPromptCard, RoundPromptPlayer, RoundPromptGame} from '../types/roundPrompts.js';
import AllPlayerPrompt = require('./allplayerprompt.js');

class ReadyPrompt<Card extends RoundPromptCard = RoundPromptCard, Player extends RoundPromptPlayer<Card> = RoundPromptPlayer<Card>,
    Game extends RoundPromptGame<Card, Player> = RoundPromptGame<Card, Player>> extends AllPlayerPrompt<Card, Player, Game> {
    declare done?: boolean;
    completionCondition(_player?: Player) {
        return this.done;
    }

    activePrompt() {
        return {
            menuTitle: 'Ready?',
            buttons: [
                { arg: 'selected', text: 'Done' }
            ]
        };
    }

    waitingPrompt() {
        return { menuTitle: 'Waiting for opponent...' };
    }

    onMenuCommand(_player?: Player) {
        this.done = true;
        //this.game.addMessage('{0} is ready to move on', player);
    }
}

export = ReadyPrompt;
