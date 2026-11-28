import type DrawCard = require('../drawcard.js');
import type Player = require('../player.js');
import type Shootout = require('../gamesteps/shootout.js');
import type Event = require('../event.js');
import type {EventPayloads, EventNode} from './events.js';
import type {ActionContext} from './gameActions.js';
import type {EngineFrame} from './core.js';
import type {AbilityPlayType} from './resolution.js';
import type {ShootoutEvents} from './shootouts.js';
import type {PhaseIdentifier} from './phases.js';
import type PlayWindow = require('../gamesteps/playwindow.js');
import type Game = require('../game.js');
import type DudeCard = require('../dudecard.js');
import type {BountyCollector} from './gameActions.js';
import type {MovementOptions} from './movementActions.js';
import type {PullContext} from './core.js';

export interface EventAbility {
    abilitySourceType?: string;
    card?: DrawCard;
    cancel?(markAsUsed?: boolean): unknown;
    isAction(): boolean;
    isCardAbility(): boolean;
    playTypePlayed(): AbilityPlayType | undefined;
}

// Named engine events keep the payload fields copied onto Event instances.
// Specialized/custom card events can supply their own schema during migration.
type NormalizedShootoutEvents = {[Name in keyof ShootoutEvents]: ShootoutEvents[Name] extends undefined ? Record<never, never> : ShootoutEvents[Name]};
export interface GameEventPayloads extends EventPayloads<DrawCard, Player, ActionContext>, NormalizedShootoutEvents {
    onCardLeftPlay: {player: Player; card: DrawCard; targetLocation?: string; originalGameLocation?: string};
    onStatChanged: {player: Player; stat: string; amount: number};
    onCardAbilityResolved: {ability: EventAbility; context: EngineFrame};
    onAbilityResolutionStarted: {ability: EventAbility; context: EngineFrame};
    onAbilityResolutionFinished: {ability: EventAbility; context: EngineFrame};
    onCardPlayed: {player: Player; card: DrawCard; originalLocation?: string; ability: EventAbility};
    onPhaseStarted: {phase: PhaseIdentifier};
    onPhaseEnded: {phase: PhaseIdentifier};
    onAtEndOfPhase: {phase: PhaseIdentifier};
    onShootoutPhaseStarted: {shootout: Shootout};
    onShootoutPhaseFinished: {phase: PhaseIdentifier; shootout: Shootout; winner: Player | null | undefined};
    onLeaderPosseFormed: {shootout: Shootout};
    onHandResultDetermined: {player: Player};
    onTimeExpired: Record<never, never>;
    onPlayWindowOpened: {playWindow: PlayWindow<DrawCard, Player, Game>};
    onPlayWindowClosed: {playWindow: PlayWindow<DrawCard, Player, Game>};
    onLowballWinnerDetermined: {winner: Player};
    onPassAction: {playWindow: PlayWindow<DrawCard, Player, Game>; player?: Player | null};
    onDrawHandDiscarded: {player: Player};
    onCardEntersPlay: {card: DrawCard; player: Player; originalLocation?: string; playingType?: import('./reducers.js').PlayingType; target?: unknown; context?: EngineFrame};
    onDudeLeftLocation: {card: DudeCard; gameLocation: import('../gamelocation.js').GameLocation; options: MovementOptions};
    onCardPulled: {card: DrawCard; value: DrawCard['value']; suit: DrawCard['suit']; props: import('./core.js').StoredPullProperties};
    onGadgetInventing: {gadget: DrawCard; scientist: DudeCard; bootedToInvent: boolean};
    onPlayersAntedForLowball: {gamblingPhase: {lowballPot: number}};
    onGadgetInvented: {gadget: DrawCard; scientist: DudeCard; context?: EngineFrame};
    onAtStartOfSundown: Record<never, never>;
    onAfterHandRefill: {player: Player};
    onDudeRejectedCallOut: {caller: DudeCard; callee: DudeCard};
    onDudeAcceptedCallOut: {caller: DudeCard; callee: DudeCard};
    onFirstPlayerDetermined: {player: Player};
    onDudeCalledOut: {caller: DudeCard; callee: DudeCard; canReject: boolean};
    onSundownAfterVictoryCheck: Record<never, never>;
    onShooterToBePicked: {player: Player};
    onJobSuccessful: {job: import('./jobs.js').JobResult<DrawCard | import('../townsquarecard.js')>; ability: EventAbility; context?: EngineFrame};
    onPulledCardHandled: {player: Player; card: DrawCard};
    onSetupDrawDeckShuffled: {player: Player};
    onCardAbilityInitiated: {player: Player; source?: DrawCard | null; ability: EventAbility; targets: (DrawCard | import('../townsquarecard.js'))[]};
    onProductionReceived: Record<never, never>;
    onRoundEnded: Record<never, never>;
    onDudeEnteredLocation: {card: DudeCard; gameLocation: import('../gamelocation.js').GameLocation; options: MovementOptions};
    onPullForSkill: {player: Player; difficulty: DrawCard['value']; skillRating: number | undefined; checkBonus: number; properties: import('./core.js').StoredPullProperties};
    onSetupFinished: Record<never, never>;
    onDrawHandsRevealed: {shootout: Shootout | null};
    onBountyCollected: {card: DudeCard; collector: BountyCollector | undefined};
    onDudeJoiningPosse: {card: DudeCard; leaderPosse: boolean | null | undefined; options: MovementOptions};
    onDudeJoinedPosse: {card: DudeCard; leaderPosse: boolean | null | undefined; options: MovementOptions};
    onTakenCasualties: {player: Player | null | undefined; shootout: Shootout; casualtiesTaken: DrawCard[]};
    onPullSuccess: {source?: DrawCard; pullingDude?: DudeCard | null; player: Player; context?: PullContext;
        pulledCard: DrawCard; pulledValue: DrawCard['value']; pulledSuit: DrawCard['suit'];
        difficulty?: number | null; pullBonus: number};
    onShooterPicked: {card: DudeCard; player: Player};
    onDudeBecomesStud: {card: DudeCard};
    onGhostRockTransferred: {source: DrawCard | Player; target: DrawCard | Player; amount: number};
    onCasualtyChosen: {player: Player; shootout: Shootout; card: DrawCard; type: import('./casualties.js').CasualtyType};
}
export type EmptyGameEventName = {[Name in GameEventName]: keyof GameEventPayloads[Name] extends never ? Name : never}[GameEventName];
export type GameEventName = keyof GameEventPayloads;
export type GameEvent<Name extends GameEventName = GameEventName> = {
    [Key in Name]: Event<GameEventPayloads[Key]> & GameEventPayloads[Key] & {name: Key}
}[Name];
export type CardScriptEvent<Name extends Exclude<GameEventName, 'onTimeExpired'> = Exclude<GameEventName, 'onTimeExpired'>> = {
    [Key in Name]: EventNode & GameEventPayloads[Key] & {
        name: Key;
        handler(event: CardScriptEvent<Key>): unknown;
        replaceHandler(handler: (event: CardScriptEvent<Key>) => unknown): void;
    }
}[Name];

export type GameEmittedEvent<Name extends GameEventName> = Name extends 'onTimeExpired' ? undefined : GameEvent<Name>;
