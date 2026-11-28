import UiPrompt = require('./uiprompt.js');
import type { ChoosingPlayer, UiPromptGame, PromptSource, PromptInfo } from '../types/prompts.js';

interface YesNoProperties<Player> { source?: PromptSource | null; title?: string; promptInfo?: PromptInfo; promptTitle?: string; onYes?: (player: Player) => unknown; onNo?: (player: Player) => unknown }

class ChooseYesNoPrompt<Card = unknown, Player extends ChoosingPlayer<Card> = ChoosingPlayer<Card>, Game extends UiPromptGame<Player> = UiPromptGame<Player>> extends UiPrompt<Card, Player, Game, unknown> {
    player: Player;
    source: PromptSource | null | undefined;
    title: string | undefined;
    promptInfo: PromptInfo | undefined;
    promptTitle: string | undefined;
    onYes: (player: Player) => unknown;
    onNo: (player: Player) => unknown;
    constructor(game: Game, player: Player, properties: YesNoProperties<Player>) {
        super(game);
        this.player = player;
        this.source = properties.source;
        this.title = properties.title;
        this.promptInfo = properties.promptInfo;
        this.promptTitle = properties.promptTitle;
        this.onYes = properties.onYes || (() => true);
        this.onNo = properties.onNo || (() => true);
    }

    activeCondition(player: Player) {
        if(this.player === this.game.automaton) {
            return player === this.player.getOpponent();
        }        
        return this.player === player;
    }

    activePrompt() {
        return {
            menuTitle: this.title,
            buttons: [
                { arg: 'yes', text: 'Yes' },
                { arg: 'no', text: 'No' }
            ],
            promptTitle: this.source ? this.source.title : this.promptTitle,
            promptInfo: this.promptInfo || 
                (this.player === this.game.automaton ? { type: 'info', message: this.player.name } : undefined)
        };
    }    

    onMenuCommand(player: Player, arg: unknown) {
        if(this.player === this.game.automaton) {
            player = this.player;
        }        
        if(arg === 'yes') {
            this.onYes(player);
        }
        if(arg === 'no') {
            this.onNo(player);
        }        
        this.complete();
        return true;
    }
}

export = ChooseYesNoPrompt;
