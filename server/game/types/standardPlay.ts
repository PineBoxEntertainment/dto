import type DrawCard = require('../drawcard.js');
import type TownsquareCard = require('../townsquarecard.js');
import type Player = require('../player.js');
import type Game = require('../game.js');
import type {CardActionContext} from './cardActions.js';
import type {TargetProperties} from './prompts.js';
import type {PlayingType} from './reducers.js';
import type {PutIntoPlayOptions} from './movementActions.js';
import type GameActions = require('../GameActions/index.js');
export type PlayTarget = DrawCard | TownsquareCard;
export type StandardPlayContext = CardActionContext<PlayTarget, Player, Game, string, DrawCard>;
export interface StandardPlayProperties extends PutIntoPlayOptions {
    playType?: PlayingType;
    abilitySourceType?: string;
    targetProperties?: TargetProperties<PlayTarget, Player, StandardPlayContext>;
    targetParent?: import('./physicalCards.js').AttachmentHost;
    scientist?: import('../dudecard.js');
    reduceAmount?: number;
    minimum?: number;
}
export type StandardPlayEvent = ReturnType<ReturnType<typeof GameActions.putIntoPlay>['createEvent']>;
export type StandardPlayCallback = (event: StandardPlayEvent) => unknown;
