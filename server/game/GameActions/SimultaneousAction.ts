import GameAction = require('./GameAction.js');
import SimultaneousEvents = require('../SimultaneousEvents.js');
import ThenAbilityAction = require('./ThenAbilityAction.js');
import NullEvent = require('../NullEvent.js');
import type { SelectableCard } from '../types/selectors.js';
import type { ChoosingPlayer } from '../types/prompts.js';
import type { EventNode } from '../types/events.js';
import type { ActionContract, ThenGame, SelfPlayer, ParentContext, ThenFactory } from '../types/actionComposition.js';

class SimultaneousAction<Card extends SelectableCard = SelectableCard,
    Player extends SelfPlayer<Card, Player> = ChoosingPlayer<Card>, Game extends ThenGame<Card, Player> = ThenGame<Card, Player>,
    Context extends object | undefined = ParentContext<Card, Player, Game>, Name extends string = string> extends GameAction<NonNullable<Context>> {
    actionFactory: ActionContract<Context, EventNode>[] | ((context: Context) => ActionContract<Context, EventNode>[]);
    constructor(factory: ActionContract<Context, EventNode>[] | ((context: Context) => ActionContract<Context, EventNode>[])) {
        super();
        this.actionFactory = factory;
    }
    allow(context: Context) {
        const actions = this.resolveActions(context);
        return actions.length > 0 && actions.some(action => action.allow(context));
    }
    createEvent(context: Context) {
        const event = new SimultaneousEvents();
        for(const action of this.resolveActions(context)) {
            event.addChildEvent(action.allow(context) ? action.createEvent(context) : new NullEvent());
        }
        return event;
    }
    then(factory: ThenFactory<Card, Player, Game, NonNullable<Context> & ParentContext<Card, Player, Game>, EventNode, Name>) {
        return new ThenAbilityAction<Card, Player, Game, NonNullable<Context> & ParentContext<Card, Player, Game>, EventNode, Name>(this, factory);
    }
    resolveActions(context: Context) {
        return typeof this.actionFactory === 'function' ? this.actionFactory(context) : this.actionFactory;
    }
}
export = SimultaneousAction;
