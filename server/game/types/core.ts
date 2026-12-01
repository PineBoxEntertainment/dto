import type {UserSettings, UserDetails} from '../../types/user.js';
import type {CardData, PackData, RestrictedListData, EventData} from '../../types/cards.js';
import type Game = require('../game.js');
import type Player = require('../player.js');
import type DrawCard = require('../drawcard.js');
import type DudeCard = require('../dudecard.js');
import type TownsquareCard = require('../townsquarecard.js');
import type {ResolutionStage} from './abilities.js';
import type {AbilityPlayType} from './resolution.js';
import type {EventNode, EventHandler, TriggeredAbilityType} from './events.js';
import type {PlayingType} from './reducers.js';
import type {PutIntoPlayOptions} from './movementActions.js';
export type EngineUser = Partial<Omit<UserDetails, 'username' | 'settings'>> & {username: string; settings: UserSettings; forSoloPlayer?: boolean};
export interface CoreRouter {handleError(game: Game, error: unknown): void; gameWon(game: Game): void; rematch(game: Game): void}
export interface CoreGameDetails {
    id: string; name: string; owner: {username: string}; event?: EventData; restrictedList?: RestrictedListData;
    allowSpectators?: boolean; showHand?: boolean; useGameTimeLimit?: boolean; gameTimeLimit?: number | string;
    savedGameId?: string; gameType?: string; password?: string;
    players?: Record<string, {id: string | number; user: EngineUser}>;
    spectators?: Record<string, {id: string | number; user: EngineUser}>;
    soloPlayer?: {user: EngineUser};
}
export interface CoreGameOptions {cardData?: CardData[] | Record<string, CardData>; packData?: PackData[]; restrictedListData?: RestrictedListData[]; router?: CoreRouter}
export interface EngineFrame {
    game?: unknown; player?: unknown; source?: unknown; resolutionStage?: ResolutionStage;
    ability?: {playTypePlayed?(): AbilityPlayType | undefined; isCardAbility?(): boolean; title?: string; isJob?: boolean};
    cardToUpgrade?: DrawCard | null | false; comboNumber?: number;
    costs?: {ghostrock?: number}; target?: unknown;
    totalPullValue?: number; pull?: Partial<import('./techniques.js').PullInfo>;
}
export interface AdditionalPile {cards: DrawCard[]; title?: string; area?: string; private?: boolean}
export interface CorePutIntoPlayOptions extends Omit<PutIntoPlayOptions, 'context'> {
    context?: EngineFrame; booted?: boolean; force?: boolean; targetParent?: import('./physicalCards.js').AttachmentHost | null;
    scientist?: DudeCard; isEffectExpiration?: boolean; originalLocation?: string;
}
export interface MoveCardOptions {bottom?: boolean; isDupe?: boolean; raiseEvents?: boolean; parent?: import('./physicalCards.js').AttachmentHost | null; isPull?: boolean}
export type CardCallback = (cards: DrawCard[]) => unknown;
export interface PullContext extends Pick<EngineFrame, 'source' | 'ability' | 'totalPullValue'> {player: Player; source?: DrawCard | null; pull?: import('./techniques.js').PullInfo}
export interface PullProperties<Context extends PullContext = PullContext> {
    context?: Context; source?: DrawCard; pullingDude?: DudeCard | null;
    successCondition?: (value: number) => unknown; successHandler?: (context: Context) => unknown;
    failHandler?: (context: Context) => unknown; pullBonus?: number;
    player?: Player; difficulty?: number | null; chatCommandDiff?: number | string; bootedToInvent?: boolean;
}
export type StoredPullProperties = Omit<PullProperties<never>, 'context'> & {context?: PullContext};
export interface CoreAbility {
    eventType?: TriggeredAbilityType; abilitySourceType?: string;
    playTypePlayed?(): AbilityPlayType | undefined; title?: string;
}
export interface CoreWindow {
    canTriggerAbility(ability: import('./abilityWindows.js').WindowAbility): boolean;
    registerAbility(ability: import('./abilityWindows.js').WindowAbility, event: import('./triggeredAbilities.js').AbilityTriggerEvent): void;
    clearAbilityResolution(ability: import('./abilityWindows.js').WindowAbility): void;
}
export interface BeforeHandler {handler: EventHandler<EventNode>; useOnce: boolean; condition(event: EventNode): boolean}

export interface ManagedReducer {
    canReduce(playingType: PlayingType | undefined, card: DrawCard, context?: unknown): boolean;
    getAmount(card: DrawCard): number;
    registerEvents(): void; unregisterEvents(): void;
    markUsed(): void; markUnused(): void; isExpired(): boolean;
}
export interface EmptyOpponent {
    name: string; isCheatin(): false; modifyGhostRock(amount: number): unknown;
    equals(player: {name?: string}): boolean;
    cardsInPlay: DrawCard[]; drawDeck: DrawCard[]; hand: DrawCard[]; deadPile: DrawCard[];
}

export type EngineTargets = Record<string, DrawCard | TownsquareCard>;
export type EngineResolutionContext = import('./resolution.js').ResolverContext<DrawCard, Player, EngineTargets>;
export type EngineResolutionAbility<Context extends EngineResolutionContext> = import('./resolution.js').ResolverAbility<Context, DrawCard, Player, EngineTargets>;

export type EngineCardTarget = DrawCard | TownsquareCard;
