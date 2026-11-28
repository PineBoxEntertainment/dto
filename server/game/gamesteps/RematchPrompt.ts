import AllPlayerPrompt = require('./allplayerprompt.js');
import type {PromptPlayer} from '../types/prompts.js';
import type {RematchGame} from '../types/specializedPrompts.js';

class RematchPrompt<Player extends PromptPlayer = PromptPlayer, Game extends RematchGame<Player> = RematchGame<Player>> extends AllPlayerPrompt<unknown, Player, Game> {
    requestingPlayer: Player;
    completedPlayers: Set<Player>;
    cancelled: boolean;
    constructor(game: Game, requestingPlayer: Player) {
        super(game);

        this.requestingPlayer = requestingPlayer;
        this.completedPlayers = new Set([requestingPlayer]);
        this.cancelled = false;
    }

    completionCondition(player: Player) {
        return this.cancelled || this.completedPlayers.has(player);
    }

    activePrompt() {
        return {
            menuTitle: `${this.requestingPlayer.name} would like a rematch. Allow?`,
            buttons: [
                { arg: 'yes', text: 'Yes' },
                { arg: 'no', text: 'No' }
            ]
        };
    }

    waitingPrompt() {
        return {
            menuTitle: 'Waiting for opponent to agree to rematch'
        };
    }

    onMenuCommand(player: Player, arg: unknown) {
        if(arg === 'yes') {
            this.game.addAlert('info', '{0} agrees to a rematch, setting it up now', player);
            this.completedPlayers.add(player);
        } else {
            this.game.addAlert('info', '{0} would not like a rematch', player);
            this.cancelled = true;
        }

        return true;
    }

    onCompleted() {
        if(this.cancelled) {
            return;
        }

        this.game.rematch();
        this.game.addAlert('danger', '{0} uses /rematch to reset the game and start a rematch', this.requestingPlayer);
    }
}

export = RematchPrompt;
