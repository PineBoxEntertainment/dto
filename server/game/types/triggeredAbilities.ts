import type {PaymentCard, PaymentPlayer, PaymentGame} from './paymentCosts.js';
import type { NonChoosingOpponent } from './prompts.js';
import type { SelectableCard, MatchingController } from './selectors.js';
import type { ChoosingPlayer } from './prompts.js';
import type { AbilityDefinitionGame, AbilityDefinitionProperties } from './abilityDefinitions.js';
import type TriggeredAbilityContext = require('../TriggeredAbilityContext.js');
import type TriggeredAbility = require('../triggeredability.js');
import type BaseAbility = require('../baseability.js');

// Trigger capabilities retain the actual event object/payload. They do not
// declare every event emitted by the still-JavaScript Game/card engine.
export interface AbilityTriggerEvent {name: string; cancelled: boolean; cancel(): void}
export interface HandlerReplacingEvent<Event> {replaceHandler(handler: (event: Event) => unknown): void}
export type TriggerConditions<Event extends AbilityTriggerEvent> = Partial<Record<Event['name'], (event: Event) => boolean>>;
export interface ReactionCard<Player = unknown> extends SelectableCard, PaymentCard {
    location: string | undefined;
    controller: PaymentCard['controller'] & MatchingController & {availableGrifterActions: number};
    canUseControllerAbilities(player: Player): boolean | null | undefined;
    isAnyBlank(): boolean;
}
export interface TraitReactionCard<Player = unknown> extends ReactionCard<Player> {isTraitBlank(): boolean}
export interface ReactionPlayer<Card> extends Omit<PaymentPlayer, 'getOpponent' | 'isCardInPlayableLocation'>, Omit<ChoosingPlayer<Card>, 'getOpponent'> {
    getOpponent(): ReactionPlayer<Card> | NonChoosingOpponent;
    canTrigger(ability: object): boolean;
    isCardInPlayableLocation(card: Card | PaymentCard, playingType: import('./reducers.js').PlayingType): boolean;
}
export interface TriggerGame<Card extends SelectableCard, Player, Event extends AbilityTriggerEvent> extends AbilityDefinitionGame<Card, Player>, PaymentGame {
    on(name: string, handler: (event: Event) => unknown): unknown;
    removeListener(name: string, handler: (event: Event) => unknown): unknown;
    registerAbility(ability: object, event: Event): void;
    wasHeadlineUsed(): boolean;
}
export interface TriggeredDefinitionProperties<Card extends SelectableCard, Player, Context, Ability, Event extends AbilityTriggerEvent, Name extends string>
    extends AbilityDefinitionProperties<Card, Player, Context, Ability, Name> {
    when?: TriggerConditions<Event>;
    grifter?: boolean;
    player?: (player: Player) => boolean;
    location?: string | string[];
    ignoreActionCosts?: boolean;
    limit?: number;
    repeatable?: boolean;
    isLimitForRound?: boolean;
}
export interface ReactionTitleProperties<Context> {title?: string | ((context: Context) => string | null | undefined)}
export type SelfReactionPlayer<Card, Player> = PaymentPlayer & Omit<ReactionPlayer<Card>, 'getOpponent'> & {getOpponent(): Player | NonChoosingOpponent};
export type ReactionContext<Card extends SelectableCard, Player extends SelfReactionPlayer<Card, Player>,
    Game extends TriggerGame<Card, Player, Event>, Event extends AbilityTriggerEvent & Partial<HandlerReplacingEvent<Event>>, Name extends string, Source extends Card & ReactionCard<Player> = Card & ReactionCard<Player>> =
    TriggeredAbilityContext<Game, Player, Source, TriggeredAbility<Card, Player, Event, Game, Name, Source>, Event,
        Record<string, unknown>, Record<Name | 'target', Card>>;
export type ReactionProperties<Card extends SelectableCard, Player extends SelfReactionPlayer<Card, Player>,
    Game extends TriggerGame<Card, Player, Event>, Event extends AbilityTriggerEvent & Partial<HandlerReplacingEvent<Event>>, Name extends string, Source extends Card & ReactionCard<Player> = Card & ReactionCard<Player>> =
    TriggeredDefinitionProperties<Card, Player, ReactionContext<Card, Player, Game, Event, Name, Source>,
        BaseAbility<Card, Player, ReactionContext<Card, Player, Game, Event, Name, Source>, Name>, Event, Name>;
