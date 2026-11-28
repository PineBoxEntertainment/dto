import type DrawCard = require('../drawcard.js');
import type DudeCard = require('../dudecard.js');
import type TownsquareCard = require('../townsquarecard.js');
import type Player = require('../player.js');
import type {StandardPlayContext} from './standardPlay.js';
export type PosseTarget = DrawCard | TownsquareCard;
export interface PossePromptJob {card: DrawCard; context?: StandardPlayContext; posseCondition?: (job: PossePromptShootout, dudes: DudeCard[]) => unknown}
export interface PossePromptShootout {
    options: {isJob?: boolean; jobAbility?: PossePromptJob};
    leader: DudeCard;
    mark: PosseTarget;
    leaderPlayer: {id?: string | number; name?: string} | null | undefined;
    opposingPlayer: {id?: string | number; name?: string} | null | undefined;
    cancelled: boolean;
    isJob(): boolean | undefined;
    isInShootout(card: DrawCard): boolean | undefined;
    getPosseByPlayer(player: Player): unknown;
    endShootout(): unknown;
    pickShooter(card: DudeCard): unknown;
}
