import type Shootout = require('../gamesteps/shootout.js');
import type Player = require('../player.js');
import type DrawCard = require('../drawcard.js');
import type TownsquareCard = require('../townsquarecard.js');
import type {PossePromptJob} from './possePrompts.js';
import type {PhaseIdentifier} from './phases.js';

export interface ShootoutJob extends PossePromptJob {
    unpayCosts(context: object | undefined): unknown;
    setResult(success: boolean | null, job: Shootout): unknown;
    reset(): unknown;
}
export interface ShootoutOptions {
    isJob?: boolean;
    isSimulation?: boolean;
    jobAbility?: ShootoutJob;
}
// Restrictions receive these values unchanged; individual restrictions narrow them.
export interface ShootoutRestriction {
    isMatch(type: unknown, context: unknown, controller: unknown): unknown;
}
export interface ShootoutLocation {
    uuid: string;
    locationCard: DrawCard | TownsquareCard;
    title?: string;
    isTownSquare(): boolean;
    isHome(player: Player): boolean;
    isAdjacent(uuid: string): boolean | undefined;
}
export type ShootoutTiebreak = {decision: 'exact tie'} |
    {decision: 'rank modifier' | 'tiebreaker'; winner: Player; loser: Player};
export interface ShootoutEvents {
    onPossesFormed: {shootout: Shootout};
    onShootoutRoundStarted: undefined;
    onShootoutPhaseStarted: {shootout: Shootout};
    onShootoutPhaseFinished: {phase: PhaseIdentifier; shootout: Shootout; winner: Player | null | undefined};
    onDudesReturnAfterJob: {job: Shootout};
    onShootoutPossesGathered: undefined;
    onShootoutCasualtiesStepStarted: {shootoutRound: number};
    onShootoutRoundFinished: undefined;
}
