import type { QueuedStep } from './pipeline.js';
import type { AbilityMessageContext, AbilityMessageOutputter, TargetSelection, TargetValue, AbilityTargetMessageProperties } from './abilities.js';
import type { SelectableCard, SelectionContext, SelectorProperties, SelectorCardType } from './selectors.js';
import type BaseCardSelector = require('../CardSelectors/BaseCardSelector.js');

// Prompt capabilities and mutable input data; these are not the full Game/Player classes.
export interface PromptSource { title?: string }
export interface PromptCard extends PromptSource {
    uuid: string;
    selected?: boolean;
    getShortSummary(): unknown;
}
export interface PromptButton<Card = unknown> {
    text?: string;
    arg?: unknown;
    command?: string;
    method?: string;
    promptId?: string;
    disabled?: boolean | (() => unknown);
    card?: Card;
    mapCard?: boolean;
}
export interface PromptControl {
    promptId?: string;
    type?: string;
    source?: unknown;
    targets?: unknown[];
    title?: string;
    command?: string;
    method?: string;
}
export interface PromptInfo { type?: string; message?: string }
export interface PromptData<Card = unknown> {
    selectCard?: boolean;
    selectOrder?: boolean;
    popupStayOpen?: boolean;
    menuTitle?: string;
    promptTitle?: string;
    buttons?: PromptButton<Card>[];
    controls?: PromptControl[];
    promptInfo?: PromptInfo;
}
export interface PromptPlayer<Card = unknown> {
    name: string;
    setPrompt(prompt: PromptData<Card>): void;
    cancelPrompt(): void;
}
export interface ChoosingPlayer<Card = unknown> extends PromptPlayer<Card> {
    getOpponent(): ChoosingPlayer<Card>;
    isCheatin(): boolean;
    getOutfitCard(): Card;
}
export interface UiPromptGame<Player> {
    isSolo(): boolean;
    getPlayers(includeAutomaton?: boolean): Player[];
    automaton?: Player;
}
export interface MenuPromptProperties<Card = unknown> {
    activePrompt: PromptData<Card>;
    source?: PromptSource | null;
    waitingPromptTitle?: string;
    promptTitle?: string;
    hideSourceFromOpponents?: boolean;
}
export type PromptMethodName<Context extends object> = Extract<{
    [Key in keyof Context]: Context[Key] extends (...args: never[]) => unknown ? Key : never
}[keyof Context], string>;
export type CheckedMenuProperties<Card, Context extends object> = Omit<MenuPromptProperties<Card>, 'activePrompt'> & {
    activePrompt: Omit<PromptData<Card>, 'buttons'> & {
        buttons?: (Omit<PromptButton<Card>, 'method'> & { method?: PromptMethodName<Context> })[];
    };
};
export interface ChoosingGame<Card, Player> extends UiPromptGame<Player> {
    getPlayerByName(name: string): Player | null | undefined;
    promptWithMenu(player: Player, context: object, properties: MenuPromptProperties<Card>): void;
    queueStep(step: QueuedStep<Player, Card, unknown>): void;
}
export interface ChoosePlayerProperties<Player> {
    condition?: (player: Player) => boolean;
    enabled?: (player: Player) => boolean;
    onSelect(player: Player): unknown;
    onCancel?: () => unknown;
    source?: PromptSource | null;
    activePromptTitle?: string;
    waitingPromptTitle?: string;
}
export interface PlayerChoiceContext<Player, Card = unknown> {
    game: ChoosingGame<Card, Player>;
    player: Player;
    source?: PromptSource | null;
    choosingPlayer?: Player;
    opponent?: Player;
    chosenPlayer?: Player;
}
export type PlayerCondition<Player, Context> = boolean | ((player: Player, context: Context) => boolean);
export interface PlayerChoiceProperties<Player, Context> {
    chooseOpponent?: PlayerCondition<Player, Context>;
    choosePlayer?: PlayerCondition<Player, Context>;
}
export interface PlayerOrderGame<Player> extends UiPromptGame<Player> {
    getPlayersInFirstPlayerOrder(): Player[];
    getPlayerByName(name: string): Player | null | undefined;
}
export type ChoosingPlayerRule<Player> = 'current' | 'each' | 'eachOpponent' | 'opponent' |
    'thisIfLegal' | 'thisIfShootout' | ((player: Player) => boolean);
export interface TargetContext<Card extends SelectableCard, Player> extends SelectionContext<Card>, AbilityMessageContext {
    game: TargetingGame<Card, Player>;
    player: Player;
    source?: PromptSource | null;
    choosingPlayer?: Player;
    opponent?: Player;
    chosenPlayer?: Player;
    currentTargetSelection?: TargetSelection<Card, Player>;
}
export type TargetProperties<Card extends SelectableCard, Player, Context> = SelectorProperties<Card, Context> &
    AbilityTargetMessageProperties<Context> & {
        type?: 'choose' | 'select';
        choosingPlayer?: ChoosingPlayerRule<Player>;
        ifAble?: boolean;
        autoSelect?: boolean;
        activePromptTitle?: string;
        waitingPromptTitle?: string;
        ordered?: boolean;
        doneButtonText?: string;
    };
export interface TargetSelectPrompt<Card extends SelectableCard, Player, Context extends SelectionContext<Card>> {
    activePromptTitle?: string;
    source?: PromptSource | null;
    context: Context;
    selector: BaseCardSelector<Card, Context>;
    autoSelect: boolean;
    additionalButtons: PromptButton<Card>[];
    onSelect(player: Player, value: TargetValue<Card>): boolean;
    onCancel(): boolean;
    onMenuCommand(): boolean;
}
export interface TargetingGame<Card extends SelectableCard, Player> extends ChoosingGame<Card, Player>, AbilityMessageOutputter {
    allCards: Card[];
    townsquare: { locationCard: Card };
    shootout?: unknown;
    getPlayersInFirstPlayerOrder(): Player[];
    getOpponentsInFirstPlayerOrder(player: Player): Player[];
    queueSimpleStep(handler: () => unknown): void;
    promptForSelect<Context extends SelectionContext<Card>>(player: Player, properties: TargetSelectPrompt<Card, Player, Context>): void;
}
export type SpecialTarget = Extract<SelectorCardType, 'townsquare' | 'location' | 'currentHome'>;
