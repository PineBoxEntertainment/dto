import type Game = require('../game.js');
import type Player = require('../player.js');
import type DrawCard = require('../drawcard.js');
import type DudeCard = require('../dudecard.js');
import type ShootoutPosse = require('../gamesteps/shootout/shootoutposse.js');
import type {MovementOptions} from './movementActions.js';
import type {PromptSource} from './prompts.js';
export type CasualtyType = 'ace' | 'discard' | 'sendHome';
export interface FleeContext {game: Game; player: Player}
export interface CasualtyContext extends FleeContext {shootout: CasualtyShootout; source?: PromptSource; casualty: DrawCard | null; isCasualty: boolean}
export interface CasualtySummary {currentCasualtiesNum: number; maxPossibleCasualties: number; availableVictims?: DrawCard[]}
export interface CasualtyChoice {card: DrawCard; type: CasualtyType}
export interface CasualtyShootout {
    getPosseByPlayer(player: Player | null | undefined): ShootoutPosse | undefined;
    isInShootout(card: DrawCard): boolean | undefined;
    sendHome(card: DudeCard, context: FleeContext, options: MovementOptions): unknown;
    actOnPlayerPosse(player: Player, action: (dude: DudeCard) => unknown): unknown;
}
