import type {PlayWindowCard, PlayWindowPlayer, PlayWindowGame} from '../../types/playWindows.js';
import PlayerOrderPrompt = require('../playerorderprompt.js');

class CheatingResolutionPrompt<Card extends PlayWindowCard = PlayWindowCard,
    Player extends PlayWindowPlayer<Card> = PlayWindowPlayer<Card>, Game extends PlayWindowGame<Card, Player> = PlayWindowGame<Card, Player>> extends PlayerOrderPrompt<Card, Player, Game> {
    name: string;
    playWindowOpened: boolean;
    constructor(game: Game, playerNameOrder: string[] = []) {
        super(game, playerNameOrder);
        this.name = 'gambling';
        this.playWindowOpened = false;
    }

    activeCondition(player: Player) {
        return super.activeCondition(player) && player.getOpponent().isCheatin();
    }

    activePrompt() {
        return {
            menuTitle: 'Play Cheatin\' Resolution?',
            buttons: [
                { arg: 'selected', text: 'Pass' }
            ]
        };
    }

    skipCondition(player: Player | null | undefined) {
        return !player || !player.getOpponent().isCheatin();
    }

    continue() {
        const completed = super.continue();

        if(!completed) {
            if(!this.playWindowOpened || !this.game.currentPlayWindow) {
                this.game.currentPlayWindow = this;
                this.playWindowOpened = true;
                this.game.raiseEvent('onPlayWindowOpened', { playWindow: this });
            }
        } else {
            this.game.currentPlayWindow = null;
            this.game.raiseEvent('onPlayWindowClosed', { playWindow: this });
        }

        return completed;
    }

    onMenuCommand(player: Player) {
        this.markActionAsTaken(player);
    }

    markActionAsTaken(player: Player) {
        if(player !== this.currentPlayer) {
            return false;
        }

        this.completePlayer();
    }

    handleSolo() {
        if(!this.game.automaton) {
            throw new TypeError('A Solo cheating window requires an automaton');
        }
        this.game.automaton.handlePlayWindow(this);
    }

    canHandleSolo() {
        return super.canHandleSolo() && this.playWindowOpened && this.currentPlayer === this.game.automaton;
    }
}

export = CheatingResolutionPrompt;
