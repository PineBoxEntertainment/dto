// These contracts describe the data held during resolution. Engine identities
// remain generic until Game, Player, and the card hierarchy are converted.
export type ResolutionStage = 'framework' | 'target' | 'cost' | 'effect';
export type TargetValue<Choice> = Choice | Choice[] | null | undefined;
export interface TargetSelection<Choice = unknown, Player = unknown, Name extends string = string> {
    choosingPlayer: Player;
    eligibleChoices: Choice[];
    targetingType?: string;
    name: Name;
    resolved: boolean;
    cancelled: boolean;
    value: TargetValue<Choice>;
    resolve?(value: TargetValue<Choice>): void;
    isEligible?(choice: Choice): boolean;
    hasValue(): this is TargetSelection<Choice, Player, Name> & { value: Choice | Choice[] };
}
export type TargetName<Choices extends object> = Extract<keyof Choices, string>;
export type NamedSelection<Choices extends object, Player> = {
    [Name in TargetName<Choices>]: TargetSelection<Choices[Name], Player, Name>
}[TargetName<Choices>];
export type SelectedTarget<Choices extends object, Player> = NamedSelection<Choices, Player> & {
    value: Choices[TargetName<Choices>] | Choices[TargetName<Choices>][]
};
export type CostEntry<Value> = Value extends readonly (infer Item)[] ? Item : Value;
export type CostHistory<Costs extends object> = { [Name in keyof Costs]?: CostEntry<Costs[Name]>[] };
export interface CostCardState { booted: boolean; parent?: unknown }
export interface SavedCostCardInfo<Card extends CostCardState> {
    card: Card;
    booted: boolean;
    parent: Card['parent'];
}
export interface AbilityContextProperties<Game, Player, Source, Ability> {
    game: Game;
    player: Player;
    source: Source;
    ability?: Ability;
    cardToUpgrade?: Source | null;
    comboNumber?: number;
}

export interface AbilityMessageContext {
    player?: unknown;
    source?: unknown;
    target?: unknown;
    opponent?: unknown;
    chosenPlayer?: unknown;
    searchTarget?: unknown;
    currentTargetSelection?: object | null;
}
export interface AbilityMessageOutputter {
    addMessage(format: string, ...args: unknown[]): unknown;
    addAlert(type: string, format: string, ...args: unknown[]): unknown;
}
export interface AbilityMessageOutput<Context> {
    output(outputter: AbilityMessageOutputter, context: Context): void;
}
export interface AbilityMessageProperties<Context> {
    format: string;
    type?: string;
    args?: Record<string, (context: Context) => unknown>;
}
export type AbilityMessageSpec<Context> = string | AbilityMessageProperties<Context> |
    ((context: Context) => unknown) | null | undefined | false;
export interface AbilityMessageArg<Context> { name: string; getValue(context: Context): unknown }
export interface AbilityTargetMessageProperties<Context> {
    message?: AbilityMessageSpec<Context>;
    messages?: {
        selected?: AbilityMessageSpec<Context>;
        unable?: AbilityMessageSpec<Context>;
        noneSelected?: AbilityMessageSpec<Context>;
        skipped?: AbilityMessageSpec<Context>;
    } | null;
}
