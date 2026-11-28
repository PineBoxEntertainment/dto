import type { NonChoosingOpponent } from './prompts.js';
import type ThenClauseAbility = require('../ThenClauseAbility.js');
import type { SelectableCard } from './selectors.js';
import type { ChoosingPlayer } from './prompts.js';
import type { AbilityDefinitionGame } from './abilityDefinitions.js';
import type { EventNode, EventHandler } from './events.js';

export interface ActionEvent<Self extends EventNode> extends EventNode {
    thenExecute(handler: EventHandler<Self>): this;
}
export interface ActionContract<Properties, Event extends EventNode> {
    allow(properties: Properties): boolean | null | undefined;
    createEvent(properties: Properties): Event;
}
export interface ThenGame<Card extends SelectableCard, Player> extends AbilityDefinitionGame<Card, Player> {
    resolveAbility(ability: object, context: {game: ThenGame<Card, Player>; player: Player; source: Card}): unknown;
}
export type SelfPlayer<Card, Player> = Omit<ChoosingPlayer<Card>, 'getOpponent'> & {getOpponent(): Player | NonChoosingOpponent};
export interface ParentContext<Card, Player, Game> {source: Card; player: Player; game: Game}
export type ThenProperties<Card extends SelectableCard, Player extends SelfPlayer<Card, Player>,
    Game extends ThenGame<Card, Player>, Context extends ParentContext<Card, Player, Game>, Event, Name extends string> =
    ConstructorParameters<typeof ThenClauseAbility<Card, Player, Game, Context, Event, Name>>[0];
export type ThenFactory<Card extends SelectableCard, Player extends SelfPlayer<Card, Player>,
    Game extends ThenGame<Card, Player>, Context extends ParentContext<Card, Player, Game>, Event, Name extends string> =
    ThenProperties<Card, Player, Game, Context, Event, Name> | ((context: Context) => ThenProperties<Card, Player, Game, Context, Event, Name>);
