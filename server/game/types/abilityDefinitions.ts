import type { ResolutionStage, AbilityMessageSpec } from './abilities.js';
import type { AbilityPlayType } from './resolution.js';
import type { EventNode } from './events.js';
import type { SelectableCard, SelectionContext } from './selectors.js';
import type { TargetingGame, TargetContext, TargetProperties, PlayerChoiceProperties,
    CardSelectionProperties, TargetSelectPrompt, SpecialTarget } from './prompts.js';

// Capabilities used by ability definitions, not full engine classes.
export interface AbilityCost<Context> {
    action?: {name: import('./cardCosts.js').PrimitiveCardCostName};
    name?: string;
    canPay(context: Context): unknown;
    resolve?(context: Context): {resolved: boolean; value?: unknown};
    pay(context: Context): unknown;
    canUnpay?(context: Context): unknown;
    unpay?(context: Context): unknown;
}
export interface AbilityGameAction<Context> {
    name?: string;
    allow(context: Context): boolean | null | undefined;
    createEvent(context: Context): EventNode;
}
export interface AbilityOptions<Context, Ability> {
    kfDude?: import('../dudecard.js') | null;
    skipCost?: (cost: AbilityCost<Context>) => unknown;
    callback?: (ability: Ability) => unknown;
    comboNumber?: number;
    allowUsed?: boolean;
    doNotMarkActionAsTaken?: boolean;
}
export interface AbilityDefinitionProperties<Card extends SelectableCard, Player, Context, Ability, Name extends string>
    extends PlayerChoiceProperties<Player, Context> {
    cost?: AbilityCost<Context> | AbilityCost<Context>[];
    target?: SpecialTarget | TargetProperties<Card, Player, Context>;
    targets?: Record<Name, TargetProperties<Card, Player, Context>>;
    message?: AbilityMessageSpec<Context>;
    cannotBeCanceled?: boolean;
    abilitySourceType?: string;
    gameAction?: AbilityGameAction<Context>;
    choices?: Record<string, (context: Context) => unknown>;
    handler?: (context: Context) => unknown;
    printed?: boolean;
    options?: AbilityOptions<Context, Ability>;
}
type WithoutRedirectCallbacks<Props> = Props extends unknown ? Omit<Props, 'onSelect' | 'gameAction'> : never;
export type RedirectTargetProperties<Card extends SelectableCard, Player, Context extends SelectionContext<Card>, Value> =
    WithoutRedirectCallbacks<CardSelectionProperties<Card, Player, Context | undefined>> & {
        gameAction?: string | string[] | ((card: Card, context: Context | undefined) => import('./selectors.js').ActionNames);
        onSelect(player: Player, cards: Value): unknown;
    };
export interface RedirectTargetEvent<Player, Value, Properties> {
    ability: object;
    player: Player;
    cards: Value;
    properties: Properties;
}
export interface AbilityDefinitionGame<Card extends SelectableCard, Player> extends TargetingGame<Card, Player> {
    pushAbilityContext(context: object): void;
    popAbilityContext(): void;
    resolveGameAction<Context>(action: AbilityGameAction<Context>, context: Context): {thenExecute(handler: () => unknown): unknown};
    raiseEvent<Value, Properties>(name: 'onTargetsChosen', params: RedirectTargetEvent<Player, Value, Properties>,
        handler: (event: RedirectTargetEvent<Player, Value, Properties>) => unknown): unknown;
    promptForSelect<Context extends SelectionContext<Card>>(player: Player, properties: TargetSelectPrompt<Card, Player, Context>): void;
    promptForSelect<Context extends SelectionContext<Card>, Value extends Card | Card[] | undefined>(player: Player,
        properties: RedirectTargetProperties<Card, Player, Context, Value>): void;
    promptForSelect<Context extends SelectionContext<Card>>(player: Player,
        properties: CardSelectionProperties<Card, Player, Context>): void;
}
export interface AbilityDefinitionContext<Card extends SelectableCard, Player> extends TargetContext<Card, Player> {
    game: AbilityDefinitionGame<Card, Player>;
    resolutionStage: ResolutionStage;
}
export type ActionPlayType = Exclude<AbilityPlayType, 'react'>;
export type TriggeringPlayer = 'controller' | 'owner' | 'any';
export interface PlayTypePlayer<Card> {
    isSpectator(): boolean;
    isAllowed(card: unknown, triggeringPlayer: TriggeringPlayer): boolean | null | undefined;
}
export interface PlayTypeGame<Card extends SelectableCard, Player> extends AbilityDefinitionGame<Card, Player> {
    currentPlayWindow?: unknown;
    getCurrentPlayWindowName(): string | undefined;
}
