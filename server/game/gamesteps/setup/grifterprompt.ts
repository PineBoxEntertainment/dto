import type {RoundPromptCard, RoundPromptPlayer, RoundPromptGame} from '../../types/roundPrompts.js';
import ReadyPrompt = require('../readyprompt.js');

class GrifterPrompt<Card extends RoundPromptCard = RoundPromptCard, Player extends RoundPromptPlayer<Card> = RoundPromptPlayer<Card>,
    Game extends RoundPromptGame<Card, Player> = RoundPromptGame<Card, Player>> extends ReadyPrompt<Card, Player, Game> {
    completionCondition(player: Player) {
        return this.done || 
            !player.cardsInPlay.some(card => 
                card.getType() === 'dude' && 
                card.hasKeyword('grifter') &&
                !card.isScripted());
    }

    activePrompt() {
        return {
            menuTitle: 'Use unscripted Grifter?',
            buttons: [
                { arg: 'selected', text: 'Play Lowball' }
            ]
        };
    }

    onMenuCommand(player: Player) {
        this.done = true;
        this.game.addMessage('{0} is ready to play', player);
    }
}

export = GrifterPrompt;
