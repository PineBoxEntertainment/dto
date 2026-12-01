import BaseStep = require('./basestep.js');
import type { ChoosingGame, ChoosingPlayer, ChoosePlayerProperties, PromptButton, PromptSource } from '../types/prompts.js';

class ChoosePlayerPrompt<Card = unknown, Player extends ChoosingPlayer<Card> = ChoosingPlayer<Card>,
    Game extends ChoosingGame<Card, Player> = ChoosingGame<Card, Player>> extends BaseStep<Game, Player, Card> {
    condition: (player: Player) => boolean;
    enabled: (player: Player) => boolean;
    onSelect: (player: Player) => unknown;
    onCancel: () => unknown;
    source: PromptSource | null | undefined;
    activePromptTitle: string | undefined;
    waitingPromptTitle: string | undefined;

    constructor(game: Game, public player: Player, properties: ChoosePlayerProperties<Player>) {
        super(game);
        this.condition = properties.condition || (() => true);
        this.enabled = properties.enabled || (() => true);
        this.onSelect = properties.onSelect;
        this.onCancel = properties.onCancel || (() => true);
        this.source = properties.source;
        this.activePromptTitle = properties.activePromptTitle;
        this.waitingPromptTitle = properties.waitingPromptTitle;
    }

    continue() {
        const players = this.game.getPlayers().filter(player => this.condition(player));
        if(players.length === 0) {
            this.onCancel();
            return;
        }
        if(players.length === 1) {
            this.onSelect(players[0]);
            return;
        }
        const buttons: PromptButton<Card>[] = players.map(player => ({
            text: player.name, arg: player.name, method: 'selectPlayer', disabled: () => !this.enabled(player)
        }));
        buttons.push({ text: 'Cancel', method: 'cancel' });
        this.game.promptWithMenu(this.player, this, {
            activePrompt: { menuTitle: this.activePromptTitle, buttons },
            waitingPromptTitle: this.waitingPromptTitle,
            source: this.source
        });
    }

    selectPlayer(_player: Player, selectedPlayerName: string) {
        const selectedPlayer = this.game.getPlayerByName(selectedPlayerName);
        if(!selectedPlayer) {
            return false;
        }
        this.onSelect(selectedPlayer);
        return true;
    }

    cancel() {
        this.onCancel();
        return true;
    }
}

export = ChoosePlayerPrompt;
