import UiPrompt = require('./uiprompt.js');
import type { PromptPlayer, PlayerOrderGame } from '../types/prompts.js';

/**
 * Represents a UI Prompt that prompts each player individually. Prompt is done in first-player
 * order by default, but customized order can be used by passing player names in desire order 
 * (playerName[0] will be done first). 
 * Inheritors should call completePlayer() when the prompt for the
 * current player has been completed. Overriding skipCondition will exclude
 * any matching players from the prompt.
 */
class PlayerOrderPrompt<Card = unknown, Player extends PromptPlayer<Card> = PromptPlayer<Card>, Game extends PlayerOrderGame<Player> = PlayerOrderGame<Player>> extends UiPrompt<Card, Player, Game> {
    playerNameOrder: string[];
    players?: (Player | null | undefined)[];
    constructor(game: Game, playerNameOrder: string[] = []) {
        super(game);
        this.playerNameOrder = playerNameOrder;
    }

    get currentPlayer() {
        return this.lazyFetchPlayers()[0];
    }

    lazyFetchPlayers() {
        if(!this.players) {
            if(this.playerNameOrder.length === 0) {
                this.players = this.game.getPlayersInFirstPlayerOrder();
            } else {
                this.players = this.playerNameOrder.map(playerName => this.game.getPlayerByName(playerName));
            }
        }
        return this.players;
    }

    skipPlayers() {
        this.players = this.lazyFetchPlayers().filter(p => !this.skipCondition(p));
    }

    skipCondition(_player: Player | null | undefined) {
        return false;
    }

    completePlayer() {
        this.lazyFetchPlayers().shift();
    }

    setPlayers(players: Player[]) {
        this.players = players;
    }

    isComplete() {
        return this.lazyFetchPlayers().length === 0;
    }

    activeCondition(player: Player): boolean | undefined {
        return player === this.currentPlayer;
    }

    continue() {
        this.skipPlayers();
        return super.continue();
    }
}

export = PlayerOrderPrompt;
