import type {PaymentCard, PaymentPlayer, PaymentGame} from './paymentCosts.js';
import type { NonChoosingOpponent } from './prompts.js';
import type { SelectableCard, MatchingController, ActionNames } from './selectors.js';
import type { ChoosingPlayer } from './prompts.js';
import type { AbilityDefinitionProperties, PlayTypeGame, PlayTypePlayer, ActionPlayType, TriggeringPlayer } from './abilityDefinitions.js';
import type { AbilityMessageSpec } from './abilities.js';
import type AbilityContext = require('../AbilityContext.js');
import type PlayTypeAbility = require('../playTypeAbility.js');
import type BaseAbility = require('../baseability.js');

// Capabilities consumed by card actions, not the full card/shootout engine.
export interface ActionCard extends SelectableCard, PaymentCard {
    location: string | undefined;
    controller: PaymentCard['controller'] & MatchingController & {canPlayCheatinResolution(): boolean | undefined};
    parent?: {getType(): string | undefined} | null;
    isAnyBlank(): boolean;
    isTotem(): boolean;
    getGameLocation(): unknown;
}
export interface ActionPlayer<Card> extends Omit<PaymentPlayer, 'getOpponent' | 'isCardInPlayableLocation'>, Omit<ChoosingPlayer<Card>, 'getOpponent'>, PlayTypePlayer<Card> {
    getOpponent(): ActionPlayer<Card> | NonChoosingOpponent;
    canTrigger(ability: object): boolean;
    isCardInPlayableLocation(card: Card | PaymentCard, playingType: import('./reducers.js').PlayingType): boolean;
}
export type SelfActionPlayer<Card, Player> = PaymentPlayer & Omit<ActionPlayer<Card>, 'getOpponent'> & {getOpponent(): Player | NonChoosingOpponent};
export interface ActionGame<Card extends SelectableCard, Player> extends PlayTypeGame<Card, Player>, PaymentGame {
    shootout?: {shootoutLocation: unknown; isInShootout(card: Card): boolean | undefined} | null;
    isShootoutPlayWindow(): boolean;
    wasHeadlineUsed(): boolean;
    on(name: string, handler: (...args: unknown[]) => unknown): unknown;
    removeListener(name: string, handler: (...args: unknown[]) => unknown): unknown;
    resolveAbility(ability: object, context: {game: ActionGame<Card, Player>; player: Player; source: Card}): void;
}
export type CardActionContext<Card extends SelectableCard, Player extends SelfActionPlayer<Card, Player>,
    Game extends ActionGame<Card, Player>, Name extends string, Source extends Card & ActionCard = Card & ActionCard> = AbilityContext<Game, Player, Source,
        PlayTypeAbility<Card, Player, Game, Name, Source>, Record<string, unknown>, Record<Name | 'target', Card>>;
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
export type CardActionProperties<Card extends SelectableCard, Player extends SelfActionPlayer<Card, Player>,
    Game extends ActionGame<Card, Player>, Name extends string, Source extends Card & ActionCard = Card & ActionCard> =
    AbilityDefinitionProperties<Card, Player, CardActionContext<Card, Player, Game, Name, Source>,
        BaseAbility<Card, Player, CardActionContext<Card, Player, Game, Name, Source>, Name>, Name> & {
            title?: string;
            targetController?: 'any' | 'current' | 'opponent';
            player?: Player;
            playType?: ActionPlayType | ActionPlayType[];
            triggeringPlayer?: TriggeringPlayer;
            condition?: (context: CardActionContext<Card, Player, Game, Name, Source>) => unknown;
            ifCondition?: (context: CardActionContext<Card, Player, Game, Name, Source>) => unknown;
            ifFailMessage?: AbilityMessageSpec<CardActionContext<Card, Player, Game, Name, Source>>;
            clickToActivate?: boolean;
            actionContext?: ActionRestriction<Card, CardActionContext<Card, Player, Game, Name, Source>>;
            location?: string | string[];
            limit?: number;
            repeatable?: boolean;
            isLimitForRound?: boolean;
        };
