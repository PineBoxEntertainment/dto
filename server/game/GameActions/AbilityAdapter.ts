import ThenAbilityAction = require('./ThenAbilityAction.js');
import type { SelectableCard } from '../types/selectors.js';
import type { ChoosingPlayer } from '../types/prompts.js';
import type { EventNode, EventHandler } from '../types/events.js';
import type { ActionContract, ActionEvent, ThenGame, SelfPlayer, ParentContext, ThenFactory } from '../types/actionComposition.js';

class AbilityAdapter<Card extends SelectableCard = SelectableCard,
    Player extends SelfPlayer<Card, Player> = ChoosingPlayer<Card>, Game extends ThenGame<Card, Player> = ThenGame<Card, Player>,
    Context extends object | undefined = ParentContext<Card, Player, Game>, Properties extends object = object,
    Event extends ActionEvent<Event> = EventNode, Name extends string = string> {
    action: ActionContract<Properties & {context: Context}, Event>;
    propertyFactory: Properties | ((context: Context) => Properties);
    thenExecuteHandlers: EventHandler<Event>[];
    constructor(action: ActionContract<Properties & {context: Context}, Event>, propertyFactory: Properties | ((context: Context) => Properties)) {
        this.action = action;
        this.propertyFactory = propertyFactory;
        this.thenExecuteHandlers = [];
    }
    allow(context: Context) {
        return this.action.allow(this.resolveProperties(context));
    }
    createEvent(context: Context) {
        const event = this.action.createEvent(this.resolveProperties(context));
        for(const handler of this.thenExecuteHandlers) {
            event.thenExecute(handler);
        }
        return event;
    }
    resolveProperties(context: Context) {
        const baseProps = typeof this.propertyFactory === 'function' ? this.propertyFactory(context) : this.propertyFactory;
        return Object.assign({context}, baseProps);
    }
    then(factory: ThenFactory<Card, Player, Game, NonNullable<Context> & ParentContext<Card, Player, Game>, Event, Name>) {
        return new ThenAbilityAction<Card, Player, Game, NonNullable<Context> & ParentContext<Card, Player, Game>, Event, Name>(this, factory);
    }
    thenExecute(handler: EventHandler<Event>) {
        this.thenExecuteHandlers.push(handler);
        return this;
    }
}
export = AbilityAdapter;
