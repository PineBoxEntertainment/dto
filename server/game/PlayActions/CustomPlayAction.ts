import type {SelectableCard} from '../types/selectors.js';
import PlayTypeAbility = require('../playTypeAbility.js');
import type {ActionCard, ActionPlayer, SelfActionPlayer, ActionGame, CardActionContext, CardActionProperties} from '../types/cardActions.js';

class CustomPlayAction<Card extends SelectableCard = ActionCard,
    Player extends SelfActionPlayer<Card, Player> = ActionPlayer<Card>,
    Game extends ActionGame<Card, Player> = ActionGame<Card, Player>, Name extends string = string, Source extends Card & ActionCard = Card & ActionCard>
    extends PlayTypeAbility<Card, Player, Game, Name, Source> {
    condition: (context: CardActionContext<Card, Player, Game, Name, Source>) => ReturnType<PlayTypeAbility<Card, Player, Game, Name, Source>['meetsRequirements']>;
    handler: ((context: CardActionContext<Card, Player, Game, Name, Source>) => unknown) | undefined;
    title: string | undefined;

    constructor(game: Game, card: Source, properties: Omit<CardActionProperties<Card, Player, Game, Name, Source>, 'condition'> & {
        condition?: (context: CardActionContext<Card, Player, Game, Name, Source>) => ReturnType<PlayTypeAbility<Card, Player, Game, Name, Source>['meetsRequirements']>;
    }) {
        super(game, card, properties);
        this.condition = properties.condition || (() => true);
        this.handler = properties.handler;
        this.title = properties.title;
    }

    meetsRequirements(context: CardActionContext<Card, Player, Game, Name, Source>): ReturnType<PlayTypeAbility<Card, Player, Game, Name, Source>['meetsRequirements']> {
        if(!super.meetsRequirements(context)) {
            return false;
        }
        return this.condition(context);
    }

    executeHandler(context: CardActionContext<Card, Player, Game, Name, Source>) {
        if(!this.handler) {
            throw new TypeError('Custom play action requires a handler');
        }
        this.handler(context);
    }

    isAction() {
        return true;
    }
    isCardAbility() {
        return false;
    }
}
export = CustomPlayAction;
