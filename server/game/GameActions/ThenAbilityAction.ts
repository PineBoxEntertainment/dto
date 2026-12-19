import ThenClauseAbility = require('../ThenClauseAbility.js');
import type { SelectableCard } from '../types/selectors.js';
import type { ChoosingPlayer } from '../types/prompts.js';
import type { EventNode } from '../types/events.js';
import type { ActionContract, ActionEvent, ThenGame, SelfPlayer, ParentContext, ThenFactory, ThenProperties } from '../types/actionComposition.js';

class ThenAbilityAction<Card extends SelectableCard = SelectableCard,
    Player extends SelfPlayer<Card, Player> = ChoosingPlayer<Card>, Game extends ThenGame<Card, Player> = ThenGame<Card, Player>,
    Context extends ParentContext<Card, Player, Game> = ParentContext<Card, Player, Game>,
    Event extends ActionEvent<Event> = EventNode, Name extends string = string> {
    preThenAction: ActionContract<Context, Event>;
    abilityPropertiesFactory: (context: Context) => ThenProperties<Card, Player, Game, Context, Event, Name>;
    constructor(preThenAction: ActionContract<Context, Event>, factory: ThenFactory<Card, Player, Game, Context, Event, Name>) {
        this.preThenAction = preThenAction;
        this.abilityPropertiesFactory = typeof factory === 'function' ? factory : () => factory;
    }
    allow(context: Context) {
        return this.preThenAction.allow(context);
    }
    createEvent(context: Context) {
        const event = this.preThenAction.createEvent(context);
        event.thenExecute(resolvedEvent => {
            if(!resolvedEvent.resolved) {
                return;
            }
            const properties = this.abilityPropertiesFactory(context);
            const ability = new ThenClauseAbility<Card, Player, Game, Context, Event, Name>(properties);
            const thenContext = ability.createContext(context, resolvedEvent);
            if(ability.canResolve(thenContext)) { // The generic Then DSL retains its context and source types; the engine stores resolvers together.
                Reflect.apply(thenContext.game.resolveAbility, thenContext.game, [ability, thenContext]);
            }
        });
        return event;
    }
    then(factory: ThenFactory<Card, Player, Game, Context, Event, Name>) {
        return new ThenAbilityAction<Card, Player, Game, Context, Event, Name>(this, factory);
    }
}
export = ThenAbilityAction;
