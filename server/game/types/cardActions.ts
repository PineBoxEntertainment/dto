import type { SelectableCard, MatchingController, ActionNames } from './selectors.js';
import type { ChoosingPlayer } from './prompts.js';
import type { AbilityDefinitionProperties, PlayTypeGame, PlayTypePlayer, ActionPlayType, TriggeringPlayer } from './abilityDefinitions.js';
import type { AbilityMessageSpec } from './abilities.js';
import type AbilityContext = require('../AbilityContext.js');
import type PlayTypeAbility = require('../playTypeAbility.js');
import type BaseAbility = require('../baseability.js');

// Capabilities consumed by card actions, not the full card/shootout engine.
export interface ActionCard extends SelectableCard {
    location: string;
    controller: MatchingController & {canPlayCheatinResolution(): boolean};
    parent?: {getType(): string} | null;
    isAnyBlank(): boolean;
    isTotem(): boolean;
    getGameLocation(): unknown;
}
export interface ActionPlayer<Card> extends Omit<ChoosingPlayer<Card>, 'getOpponent'>, PlayTypePlayer<Card> {
    getOpponent(): ActionPlayer<Card>;
    canTrigger(ability: object): boolean;
    isCardInPlayableLocation(card: Card, playingType: 'play' | 'combo'): boolean;
}
export type SelfActionPlayer<Card, Player> = Omit<ActionPlayer<Card>, 'getOpponent'> & {getOpponent(): Player};
export interface ActionGame<Card extends SelectableCard, Player> extends PlayTypeGame<Card, Player> {
    shootout?: {shootoutLocation: unknown; isInShootout(card: Card): boolean} | null;
    isShootoutPlayWindow(): boolean;
    wasHeadlineUsed(): boolean;
    on(name: string, handler: (...args: unknown[]) => unknown): unknown;
    removeListener(name: string, handler: (...args: unknown[]) => unknown): unknown;
    resolveAbility(ability: object, context: {game: ActionGame<Card, Player>; player: Player; source: Card}): void;
}
export type CardActionContext<Card extends ActionCard, Player extends SelfActionPlayer<Card, Player>,
    Game extends ActionGame<Card, Player>, Name extends string> = AbilityContext<Game, Player, Card,
        PlayTypeAbility<Card, Player, Game, Name>, Record<string, unknown>, Record<Name | 'target', Card>>;
export interface ActionRestriction<Card extends SelectableCard, Context> {
    card?: Card | null;
    gameAction?: ActionNames | ((card: Card, context: Context) => ActionNames);
}
export interface CardActionMenu<Arg> {
    text: string | undefined;
    method: 'doAction';
    arg: Arg;
    triggeringPlayer: TriggeringPlayer;
    disabled: boolean;
    menuIcon: AbilityContext['disableIcon'];
}
export type CardActionProperties<Card extends ActionCard, Player extends SelfActionPlayer<Card, Player>,
    Game extends ActionGame<Card, Player>, Name extends string> =
    AbilityDefinitionProperties<Card, Player, CardActionContext<Card, Player, Game, Name>,
        BaseAbility<Card, Player, CardActionContext<Card, Player, Game, Name>, Name>, Name> & {
            title?: string;
            playType?: ActionPlayType | ActionPlayType[];
            triggeringPlayer?: TriggeringPlayer;
            condition?: (context: CardActionContext<Card, Player, Game, Name>) => unknown;
            ifCondition?: (context: CardActionContext<Card, Player, Game, Name>) => unknown;
            ifFailMessage?: AbilityMessageSpec<CardActionContext<Card, Player, Game, Name>>;
            clickToActivate?: boolean;
            actionContext?: ActionRestriction<Card, CardActionContext<Card, Player, Game, Name>>;
            location?: string | string[];
            limit?: number;
            repeatable?: boolean;
            isLimitForRound?: boolean;
        };
