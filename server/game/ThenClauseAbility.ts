import type { NonChoosingOpponent } from './types/prompts.js';
import BaseAbility = require('./baseability.js');
import AbilityContext = require('./AbilityContext.js');
import type {SelectableCard} from './types/selectors.js';
import type {ChoosingPlayer} from './types/prompts.js';
import type {AbilityDefinitionGame, AbilityDefinitionProperties} from './types/abilityDefinitions.js';

interface ParentContext<Card, Player, Game> {source: Card; player: Player; game: Game}
type ThenContext<Card extends SelectableCard, Player extends Omit<ChoosingPlayer<Card>, 'getOpponent'> & {getOpponent(): Player | NonChoosingOpponent},
    Game extends AbilityDefinitionGame<Card, Player>, Parent, Event, Name extends string> =
    AbilityContext<Game, Player, Card, BaseAbility<Card, Player, ThenContext<Card, Player, Game, Parent, Event, Name>, Name>,
        import('./types/cardCosts.js').EngineAbilityCosts, Record<Name | 'target', Card>> & {event: Event; parentContext: Parent};
type Properties<Card extends SelectableCard, Player extends Omit<ChoosingPlayer<Card>, 'getOpponent'> & {getOpponent(): Player | NonChoosingOpponent},
    Game extends AbilityDefinitionGame<Card, Player>, Parent, Event, Name extends string> =
    AbilityDefinitionProperties<Card, Player, ThenContext<Card, Player, Game, Parent, Event, Name>,
        BaseAbility<Card, Player, ThenContext<Card, Player, Game, Parent, Event, Name>, Name>, Name> & {
            player?: Player;
            condition?: (context: ThenContext<Card, Player, Game, Parent, Event, Name>) => boolean;
        };

class ThenClauseAbility<Card extends SelectableCard = SelectableCard,
    Player extends Omit<ChoosingPlayer<Card>, 'getOpponent'> & {getOpponent(): Player | NonChoosingOpponent} = ChoosingPlayer<Card>,
    Game extends AbilityDefinitionGame<Card, Player> = AbilityDefinitionGame<Card, Player>,
    Parent extends ParentContext<Card, Player, Game> = ParentContext<Card, Player, Game>, Event = unknown, Name extends string = string>
    extends BaseAbility<Card, Player, ThenContext<Card, Player, Game, Parent, Event, Name>, Name> {
    player: Player | undefined;
    condition: (context: ThenContext<Card, Player, Game, Parent, Event, Name>) => boolean;
    constructor(properties: Properties<Card, Player, Game, Parent, Event, Name>) {
        super(Object.assign({abilitySourceType: 'then'}, properties));
        this.player = properties.player;
        this.condition = properties.condition || (() => true);
    }
    isTriggeredAbility() {
        return false;
    }
    createContext(parentContext: Parent, event: Event) {
        // Object.assign adds the same two legacy fields without changing the
        // AbilityContext prototype, preserving parent/event identity.
        return Object.assign(new AbilityContext<Game, Player, Card, this, import('./types/cardCosts.js').EngineAbilityCosts, Record<Name | 'target', Card>>({
            ability: this, game: parentContext.game, player: this.player || parentContext.player, source: parentContext.source
        }), {event, parentContext});
    }
    meetsRequirements(context: ThenContext<Card, Player, Game, Parent, Event, Name>) {
        return this.condition(context);
    }
}
export = ThenClauseAbility;
