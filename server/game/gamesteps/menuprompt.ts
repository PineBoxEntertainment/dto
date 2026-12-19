import UiPrompt = require('./uiprompt.js');
import type { PromptCard, ChoosingPlayer, UiPromptGame, CheckedMenuProperties } from '../types/prompts.js';
import type { PromptMethod } from '../types/pipeline.js';

class MenuPrompt<Card extends PromptCard = PromptCard, Player extends ChoosingPlayer<Card> = ChoosingPlayer<Card>,
    Context extends object = object, Game extends UiPromptGame<Player> = UiPromptGame<Player>, MenuArg = unknown>
    extends UiPrompt<Card, Player, Game, MenuArg> {
    constructor(game: Game, public player: Player, public context: Context,
        public properties: CheckedMenuProperties<Card, Context>) {
        super(game);
        if(properties.source && !properties.waitingPromptTitle && !properties.hideSourceFromOpponents) {
            properties.waitingPromptTitle = 'Waiting for opponent to use ' + properties.source.title;
        }
    }

    static legacy<Card extends PromptCard, Player extends ChoosingPlayer<Card>, Context extends object, Game extends UiPromptGame<Player>>(game: Game, player: Player, context: Context, properties: import('../types/prompts.js').MenuPromptProperties<Card>) {
        // Legacy callers supply method strings; onMenuCommand validates the receiver and displayed button.
        return new MenuPrompt<Card, Player, Context, Game>(game, player, context, properties as CheckedMenuProperties<Card, Context>);
    }

    activeCondition(player: Player) {
        if(this.player === this.game.automaton) {
            return player === this.player.getOpponent();
        }
        return player === this.player;
    }

    activePrompt() {
        const promptTitle = this.properties.promptTitle || (this.properties.source ? this.properties.source.title : undefined);
        const promptInfo = this.player === this.game.automaton ? { type: 'info', message: this.player.name } : undefined;
        return Object.assign({ promptTitle, promptInfo }, this.properties.activePrompt);
    }

    waitingPrompt() {
        return { menuTitle: this.properties.waitingPromptTitle || 'Waiting for opponent' };
    }

    onMenuCommand(player: Player, arg: MenuArg, method?: PromptMethod) {
        if(this.player === this.game.automaton) {
            player = this.player;
        }
        if(player !== this.player || !method) {
            return false;
        }
        const methodButton = this.getButton(method, arg);
        const handler: unknown = Reflect.get(this.context, method);
        if(typeof handler !== 'function' || this.properties.activePrompt.buttons && !methodButton) {
            return false;
        }
        const contextArg = methodButton && methodButton.card && methodButton.mapCard ? methodButton.card : arg;
        // Runtime method dispatch remains a narrow boundary until all menu contexts
        // are converted. Validate the method/button, retain `this`, and erase only
        // this invocation's arguments; the constructor checks declared method names.
        const invoke = handler as (player: Player, arg: MenuArg | Card, method: string) => unknown;
        if(invoke.call(this.context, player, contextArg, method)) {
            this.complete();
        }
        return true;
    }

    getButton(method: string, arg: MenuArg) {
        return this.properties.activePrompt.buttons && this.properties.activePrompt.buttons.find(button =>
            button.method === method && (!button.mapCard || button.card?.uuid === arg));
    }
}

export = MenuPrompt;
