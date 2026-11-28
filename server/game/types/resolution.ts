import type ResolvedTargets = require('../gamesteps/ResolvedTargets.js');
import type Event = require('../event.js');
import type { EventNode } from './events.js';
import type { ResolutionStage, NamedSelection, TargetValue, TargetSelection, AbilityMessageSpec, AbilityMessageOutputter } from './abilities.js';
import type { ChoosingGame, PromptSource } from './prompts.js';

// Resolver capabilities, not substitutes for the full core classes.
import type {PlayingType} from './reducers.js';
export type AbilityPlayType = PlayingType | 'any' | 'noon' | 'shootout' | 'shootout:join' | 'resolution' | 'cheatin resolution' | 'react';
export type AbilityCancelReason = 'ifCondition' | 'abilityCancel';
export interface CostResolution { resolved: boolean; value?: unknown }
export interface ResolverCard<Card = unknown> extends PromptSource {
    location?: string;
    actionPlacementLocation?: string | null;
    owner: { moveCard(card: Card, location?: string | null): unknown; handlePulledCard(card: Card): unknown };
    getType(): string | undefined;
    createSnapshot(): unknown;
    hasKeyword(keyword: string): boolean;
    resetAbilities(): unknown;
    isTaoTechnique?(): boolean;
}
export interface ResolverPlayer<Card> {
    incrementCheatinResPlayed(): unknown;
    handleTaoTechniques(card: Card, dude: import('../dudecard.js') | undefined, successful: boolean | undefined): unknown;
}
export interface ResolverPull<Card> { pulledCard?: Card; isSuccessful?: boolean; doNotHandlePulledCard?: boolean }
export interface ResolverContext<Card extends ResolverCard<Card>, Player, Choices extends object> {
    player: Player;
    source?: Card | null;
    ability?: { resetKfOptions?(): unknown; playTypePlayed?(): AbilityPlayType | undefined; title?: string };
    resolutionStage: ResolutionStage;
    causedByPlayType?: AbilityPlayType;
    cardStateWhenInitiated?: ReturnType<Card['createSnapshot']>;
    targets: ResolvedTargets<Choices, Player>;
    target?: TargetValue<Choices[Extract<'target', keyof Choices>]>;
    originalLocation?: string;
    kfDude?: import('../dudecard.js');
    pull?: ResolverPull<Card>;
}
export interface ResolverAbility<Context, Card, Player, Choices extends object> {
    cancelled?: boolean;
    cancelReason?: AbilityCancelReason;
    options: { doNotMarkActionAsTaken?: boolean };
    abilitySourceType: string;
    ifCondition?: (context: Context) => unknown;
    ifFailMessage?: AbilityMessageSpec<Context>;
    usage: { increment(): unknown };
    playTypePlayed(): AbilityPlayType | undefined;
    isAction(): boolean;
    isCardAbility(): boolean;
    isPlayableActionAbility(): boolean;
    needsChoosePlayer(): boolean;
    resolvePlayer(context: Context): TargetSelection<Player, Player> | undefined;
    resolveTargets(context: Context): TargetSelection<Choices[keyof Choices], Player, keyof Choices & string>[];
    resolveCosts(context: Context): CostResolution[];
    payCosts(context: Context, onlyExpendAction: boolean): unknown;
    outputMessage(context: Context): unknown;
    executeHandler(context: Context): unknown;
    resetKfOptions?(): unknown;
}
export interface ResolutionEvents<Card, Player, Context, Ability, Choices extends object> {
    onAbilityResolutionStarted: { ability: Ability; context: Context };
    onAbilityTargetsResolution: { player: Player; source: Card | null | undefined; ability: Ability };
    onTargetsChosen: { ability: Ability; player: Player; targets: ResolvedTargets<Choices, Player> };
    onCardAbilityInitiated: { player: Player; source: Card | null | undefined; ability: Ability; targets: Choices[keyof Choices][] };
    onCardAbilityResolved: { ability: Ability; context: Context };
    onAbilityResolutionFinished: { ability: Ability; context: Context };
    onCardPlayed: { player: Player; card: Card; originalLocation?: string; ability: Ability };
}
export interface ResolverGame<Card, Player, Context, Ability, Choices extends object> extends AbilityMessageOutputter {
    currentAbilityContext?: unknown;
    shootout?: { headlineUsed?: boolean } | null;
    headlineUsed?: boolean;
    attachmentValidityCheck: { enforceValidity(): void };
    pushAbilityContext(context: Context): void;
    popAbilityContext(): void;
    markActionAsTaken(context: Context): void;
    reportError(error: unknown): void;
    checkWinCondition(): void;
    resolveEvent(event: EventNode): void;
    raiseEvent<Name extends keyof ResolutionEvents<Card, Player, Context, Ability, Choices>>(
        name: Name,
        params: ResolutionEvents<Card, Player, Context, Ability, Choices>[NoInfer<Name>],
        handler?: (event: Event<ResolutionEvents<Card, Player, Context, Ability, Choices>[Name]> &
            ResolutionEvents<Card, Player, Context, Ability, Choices>[Name]) => unknown
    ): void;
}
export interface AbilityChoice<Context> { text: string; handler(context: Context): unknown }
export interface AbilityChoiceContext<Player> { player: Player; source: PromptSource }
export type AbilityChoiceGame<Card, Player> = ChoosingGame<Card, Player> & AbilityMessageOutputter;
