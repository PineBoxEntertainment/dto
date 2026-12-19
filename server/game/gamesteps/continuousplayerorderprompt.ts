import type {PlayWindowCard, PlayWindowPlayer, PlayWindowGame} from '../types/playWindows.js';
import type {PromptButton} from '../types/prompts.js';
import type {PromptMethod, StepResult} from '../types/pipeline.js';
interface ButtonFunctions<Player> {onDone?: (player: Player | null | undefined) => StepResult; onPass?: (player: Player | null | undefined) => StepResult}
import PlayerOrderPrompt = require('./playerorderprompt.js');

/**
 * Represents a UI Prompt that prompts each player continuously.
 * Prompt is done in first-player order by default, but customized order
 * can be used by passing player names in desire order (playerName[0] will be done first).
 * Inheritors should call completePlayer() when the prompt for the
 * current player has been completed. Overriding skipCondition will exclude
 * any matching players from the prompt.
 */
class ContinuousPlayerOrderPrompt<Card extends PlayWindowCard = PlayWindowCard,
    Player extends PlayWindowPlayer<Card> = PlayWindowPlayer<Card>, Game extends PlayWindowGame<Card, Player> = PlayWindowGame<Card, Player>> extends PlayerOrderPrompt<Card, Player, Game> {
    activePromptTitle: string;
    onDone: NonNullable<ButtonFunctions<Player>['onDone']>;
    onPass: NonNullable<ButtonFunctions<Player>['onPass']>;
    buttons: PromptButton<Card>[];
    passedPlayers: (Player | null | undefined)[];
    declare player?: Player;

    constructor(game: Game, activePromptTitle: string, playerNameOrder: string[] = [], buttonFunctions: ButtonFunctions<Player> = {}) {
        super(game, playerNameOrder);
        this.activePromptTitle = activePromptTitle;
        if(buttonFunctions.onDone) {
            this.onDone = buttonFunctions.onDone;
        } else {
            this.onDone = (player) => {
                if(player !== this.currentPlayer) {
                    return false;
                }
                this.nextPlayer();
            };
        }
        if(buttonFunctions.onPass) {
            this.onPass = buttonFunctions.onPass;
        } else {
            this.onPass = (player) => {
                if(player !== this.currentPlayer) {
                    return false;
                }
                this.completePlayer();
            };
        }

        this.buttons = [
            { arg: this.player, text: 'Done', method: 'onDone'},
            { arg: this.player, text: 'Pass', method: 'onPass'}
        ];

        this.passedPlayers = [];
    }

    completePlayer(_player?: Player | null): StepResult {
        this.lazyFetchPlayers();
        this.passedPlayers.push(this.lazyFetchPlayers().shift());
        return true;
    }

    activePrompt(_player?: Player) {
        return {
            menuTitle: this.activePromptTitle,
            buttons: this.buttons
        };
    }

    nextPlayer() {
        this.lazyFetchPlayers();

        if(this.passedPlayers.length > 0) {
            this.lazyFetchPlayers().push(this.passedPlayers.shift());
        }

        this.lazyFetchPlayers().push(this.lazyFetchPlayers().shift());
    }

    onMenuCommand(player: Player, arg: unknown, method?: PromptMethod) {
        if(player !== this.currentPlayer) {
            return false;
        }

        if(!this.hasMethodButton(method)) {
            return false;
        }

        if(!method) {
            return false;
        }
        const handler: unknown = Reflect.get(this, method);
        if(typeof handler !== 'function') {
            throw new TypeError('A player-order button requires a handler');
        }
        if(Reflect.apply(handler, this, [player, arg, method])) {
            this.complete();
        }

        return true;
    }

    hasMethodButton(method: PromptMethod) {
        return this.buttons.some(button => button.method === method);
    }
}

export = ContinuousPlayerOrderPrompt;
