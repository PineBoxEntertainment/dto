import DrawCard = require('../drawcard.js');
import DudeCard = require('../dudecard.js');
import type Game = require('../game.js');
import type Player = require('../player.js');
import type TownsquareCard = require('../townsquarecard.js');
import type {CardActionContext} from './cardActions.js';
import type {PullInfo} from './techniques.js';

export type ScriptContext = CardActionContext<DrawCard | TownsquareCard, Player, Game, string, DrawCard>;
export function requireDude(value: unknown): DudeCard {
    if(!(value instanceof DudeCard)) { throw new TypeError('This card ability requires a dude'); }
    return value;
}
export function requireCard(value: unknown): DrawCard {
    if(!(value instanceof DrawCard)) { throw new TypeError('This card ability requires a physical card'); }
    return value;
}
export function requireAbility<Ability>(context: {ability?: Ability}): NonNullable<Ability> {
    if(context.ability == null) { throw new TypeError('This card effect requires its resolving ability'); }
    return context.ability;
}
export function requirePull(context: {pull?: PullInfo}): PullInfo {
    if(!context.pull) { throw new TypeError('This card ability requires a resolved pull'); }
    return context.pull;
}
export function requireShootout(game: Game) {
    if(!game.shootout) { throw new TypeError('This card ability requires an active shootout'); }
    return game.shootout;
}
