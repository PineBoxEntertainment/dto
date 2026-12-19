import {requireAutomaton} from '../../types/roundPrompts.js';
import type {RoundPromptCard, RoundPromptPlayer, RoundPromptGame} from '../../types/roundPrompts.js';
import AllPlayerPrompt = require('../allplayerprompt.js');

class NightfallPrompt<Card extends RoundPromptCard = RoundPromptCard, Player extends RoundPromptPlayer<Card> = RoundPromptPlayer<Card>,
    Game extends RoundPromptGame<Card, Player> = RoundPromptGame<Card, Player>> extends AllPlayerPrompt<Card, Player, Game> {
    completionCondition(player: Player) {
        return player.passTurn;
    }

    activePrompt() {
        return {
            menuTitle: 'Ready for Lowball?',
            buttons: [
                { arg: 'selected', text: 'Ready' }
            ]
        };
    }

    waitingPrompt() {
        return { menuTitle: 'Waiting for opponent...' };
    }

    onMenuCommand(player: Player) {
        player.passTurn = true;
    }

    handleSolo() {
        requireAutomaton<Card, Player>(this.game).passTurn = true;
    }
}

export = NightfallPrompt;
