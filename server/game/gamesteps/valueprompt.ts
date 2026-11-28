import UiPrompt = require('./uiprompt.js');
import type {UiPromptGame} from '../types/prompts.js';
import type {ValueChoosingPlayer} from '../types/specializedPrompts.js';

class ValuePrompt<Player extends ValueChoosingPlayer<Player>, Method extends string,
    Context extends Record<Method, (player: Player, value: number) => unknown>, Game extends UiPromptGame<Player> = UiPromptGame<Player>> extends UiPrompt<unknown, Player, Game> {
    player: Player;
    title: string;
    method: Method;
    context: Context;
    condition: (player: Player, value: number) => boolean;
    currentValue: number;
    valueIsSet: boolean;
    constructor(game: Game, player: Player, title: string, method: Method, context: Context, _source: unknown, condition: (player: Player, value: number) => boolean = () => true) {
        super(game);
        this.player = player;
        this.title = title;
        this.method = method;
        this.context = context;
        this.condition = condition;
        this.currentValue = 8;
        this.valueIsSet = false;
    }

    activeCondition(player: Player) {
        if(this.player === this.game.automaton) {
            return player === this.player.getOpponent() && !this.valueIsSet;
        }        
        return player === this.player && !this.valueIsSet;
    }

    activePrompt(player: Player) {
        let promptInfo;
        if(this.player === this.game.automaton) {
            player = this.player;
            promptInfo = { type: 'info', message: this.game.automaton.name };
        }        
        return {
            menuTitle: this.title,
            buttons: this.getButtons(player),
            promptInfo
        };
    }

    waitingPrompt() {
        return { menuTitle: 'Waiting for opponent to select value' };
    }

    isComplete() {
        return this.valueIsSet;
    }

    getButtons(player: Player) {
        const currentValueButton = {
            text: this.getValueText(),
            arg: 'returnValue',
            disabled: !this.condition(player, this.currentValue)
        };
        const minButton = {
            text: '',
            arg: 'setMin',
            disabled: this.currentValue === 1,
            menuIcon: 'fast-backward'
        };
        const maxButton = {
            text: '',
            arg: 'setMax',
            disabled: this.currentValue === 13,
            menuIcon: 'fast-forward'
        };
        const lessButton = {
            text: '',
            arg: 'setLess',
            disabled: this.currentValue === 1,
            menuIcon: 'step-backward'
        };
        const moreButton = {
            text: '',
            arg: 'setMore',
            disabled: this.currentValue === 13,
            menuIcon: 'step-forward'
        };
        return [minButton, lessButton, currentValueButton, moreButton, maxButton];
    }

    onMenuCommand(player: Player, arg: unknown) {
        if(this.player === this.game.automaton) {
            player = this.player;
        }        
        if(player !== this.player) {
            return false;
        }
        
        switch(arg) {
            case 'returnValue':
                this.valueIsSet = true;
                this.context[this.method](this.player, this.currentValue);
                return false;
            case 'setMax':
                this.currentValue = 13;
                return false;
            case 'setMin':
                this.currentValue = 1;
                return false;
            case 'setLess':
                this.currentValue -= 1;
                return false;
            case 'setMore':
                this.currentValue += 1;
                return false;
            default:
                break;
        }
        return false;
    }

    getValueText() {
        switch(this.currentValue) {
            case 1:
                return 'A';
            case 11:
                return 'J';
            case 12:
                return 'Q';
            case 13:
                return 'K';  
            default:
                return this.currentValue;
        }
    }
}

export = ValuePrompt;
