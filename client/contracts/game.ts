import type { CardMenuItem } from './socket';
import type { CardType, Deck, DeckStatus, EventData, GameMessage, JsonValue, RestrictedList, TimerSettings,
    UserRole, UserSettings } from './data';

export interface PlayerSummary {
    id: string | number;
    lobbyId?: string | number;
    name: string;
    left?: boolean;
    owner?: boolean;
    role?: UserRole;
    settings?: UserSettings;
    outfit?: string;
    legend?: string;
    deck: { name?: string; selected?: boolean; status?: DeckStatus };
}

export interface GameSummary {
    id: string;
    name: string;
    owner: string;
    createdAt: string;
    startedAt?: string;
    started?: boolean;
    full?: boolean;
    gameType?: string;
    allowSpectators?: boolean;
    showHand?: boolean;
    needsPassword?: boolean;
    node?: string;
    event?: EventData;
    restrictedList?: RestrictedList;
    players: Record<string, PlayerSummary>;
    spectators: { id: string | number; name: string; settings?: UserSettings }[];
    messages?: GameMessage[];
    soloPlayer?: { name: string; isAutomaton: true; deck?: Deck };
    useGameTimeLimit?: boolean;
    gameTimeLimit?: number | string;
}

export interface CardMenuButton extends CardMenuItem {text?: string | number; disabled?: boolean; menuIcon?: string | null}

export interface CardSelection {
    selected?: boolean;
    selectable?: boolean;
    unselectable?: boolean;
    order?: number;
}

export interface CardPublicState extends CardSelection {
    uuid: string;
    tokens: Record<string, number>;
    attached?: boolean;
    attachments?: CardView[];
    booted?: boolean;
    control?: number | null;
    gamelocation?: string;
    type_code?: CardType;
    shootoutStatus?: 'none' | 'calling out' | 'called out' | 'leader posse' | 'mark posse' | 'leader shooter' | 'mark shooter';
}

export interface HiddenCard extends CardPublicState {
    facedown: true;
    code?: never;
    title?: never;
}

export interface EffectView {
    duration: string;
    fromTrait?: boolean;
    gameAction?: string;
    source?: string;
    title?: string;
}

export interface VisibleCard extends CardPublicState {
    code: string;
    title: string;
    type_code: CardType;
    facedown: boolean;
    classType?: 'card';
    location?: string;
    menu?: CardMenuButton[];
    group?: string;
    shooter?: string | null;
    cost?: number | 'X' | '-' | null;
    bullets?: number | null;
    influence?: number | null;
    production?: number | null;
    upkeep?: number | null;
    value?: number | null;
    wealth?: number | null;
    suit?: string;
    controlled?: boolean;
    new?: boolean;
    scripted?: boolean;
    effects?: EffectView[];
    printedStats?: { bullets?: number | null; shooter?: string; influence?: number | null;
        control?: number | null; value?: number | null; suit?: string | null;
        keywords?: string[]; upkeep?: number | null; production?: number | null };
}

export type CardView = HiddenCard | VisibleCard;

// A face-down card can still be visible to its owner. Identity fields, not the
// facedown flag alone, distinguish the reduced hidden view sent by the server.
export function isVisibleCard(card: CardView): card is VisibleCard {
    return typeof card.code === 'string';
}

export interface PromptCard {
    uuid?: string;
    facedown?: boolean;
    title?: string;
    code?: string;
    type?: CardType;
}

export interface PromptButton {
    text?: string | number;
    arg?: JsonValue;
    command?: string;
    method?: string;
    promptId?: string;
    disabled?: boolean;
    card?: PromptCard;
    icon?: string;
    mapCard?: boolean;
    menuIcon?: string;
    timer?: boolean;
    timerCancel?: boolean;
}

export interface PromptControl {
    promptId?: string;
    type?: string;
    source?: PromptCard;
    targets?: PromptCard[];
    title?: string;
    command?: string;
    method?: string;
}

export interface PromptState {
    selectCard?: boolean;
    selectOrder?: boolean;
    popupStayOpen?: boolean;
    menuTitle?: string;
    promptTitle?: string;
    promptInfo?: { type?: string; message?: string };
    buttons?: PromptButton[];
    controls?: PromptControl[];
}

export interface PlayerView extends PromptState {
    classType: 'player';
    id: string | number;
    name: string;
    left?: boolean;
    disconnected: boolean;
    firstPlayer?: boolean;
    phase?: string;
    handRank?: number;
    inCheck?: boolean;
    cardPiles: { cardsInPlay: CardView[]; deadPile: CardView[]; discardPile: CardView[];
        drawDeck: CardView[]; hand: CardView[]; drawHand: CardView[]; beingPlayed: CardView[] };
    outfit: CardView;
    legend?: CardView | null;
    locations: { uuid: string; order: number | null }[];
    effects: EffectView[];
    stats: { ghostrock?: number | null; influence?: number | null; control?: number | null };
    timerSettings: TimerSettings;
    numDrawCards?: number;
    totalControl?: number | null;
    totalInfluence?: number | null;
    user: { username: string; isAutomaton: boolean };
}

export interface ShootoutView {
    classType: 'shootout';
    effects: EffectView[];
    round: number;
    playerStats: { player: string; shooter: string | null; studBonus: number; drawBonus: number;
        handRank?: number; baseHandRank?: number; casualties?: number; cheatinResNum: number }[];
}

export interface PendingGameState extends Omit<GameSummary, 'started'> {
    started?: false;
}

export interface TownSquareState {
    uuid: 'townsquare';
    name: 'Town Square';
    controllable: boolean;
    control: number;
    controller: {id: string | number; name: string} | null;
    attachments: CardView[];
}

export const defaultTownSquare: TownSquareState = {
    uuid: 'townsquare', name: 'Town Square', controllable: false, control: 0, controller: null, attachments: []
};

export interface RunningGameState extends Omit<GameSummary, 'started' | 'players' | 'soloPlayer' | 'messages'> {
    started: true;
    players: Record<string, PlayerView>;
    messages: GameMessage[];
    shootout: ShootoutView | null;
    townsquare?: TownSquareState;
    winner?: string;
    cancelPromptUsed?: boolean;
    round: number;
    gameTimeLimitStarted: boolean;
    gameTimeLimitStartedAt?: string | null;
    gameTimeLimitTime?: number | null;
}

export type GameState = PendingGameState | RunningGameState;

export function isRunningGame(game: GameState): game is RunningGameState {
    return game.started === true;
}
