import DrawCard = require('../drawcard.js');
import DudeCard = require('../dudecard.js');
import Townsquare = require('../townsquarecard.js');
import type Game = require('../game.js');
import type Player = require('../player.js');
import type TownsquareCard = require('../townsquarecard.js');
import type {CardActionContext} from './cardActions.js';
import type {PullInfo} from './techniques.js';

export type ScriptContext = CardActionContext<DrawCard | TownsquareCard, Player, Game, string, DrawCard>;
export type DudeScriptContext = ScriptContext & {target: DudeCard};
export function requireContext<Context>(context: Context | null | undefined): Context {
    if(context == null) { throw new TypeError('This card menu requires its captured ability context'); }
    return context;
}
export function requireDude(value: unknown): DudeCard {
    if(!(value instanceof DudeCard)) { throw new TypeError('This card ability requires a dude'); }
    return value;
}
export function requireCard(value: unknown): DrawCard {
    if(!(value instanceof DrawCard)) { throw new TypeError('This card ability requires a physical card'); }
    return value;
}
export function requireCards(value: unknown): DrawCard[] {
    if(!Array.isArray(value) || !value.every((card): card is DrawCard => card instanceof DrawCard)) { throw new TypeError('This card ability requires a physical card collection'); }
    return value;
}
export function requireDudes(value: unknown): DudeCard[] {
    if(!Array.isArray(value) || !value.every((card): card is DudeCard => card instanceof DudeCard)) { throw new TypeError('This card ability requires a dude collection'); }
    return value;
}
export function requireBoardCard(value: unknown): DrawCard | TownsquareCard {
    if(!(value instanceof DrawCard) && !(value instanceof Townsquare)) { throw new TypeError('This card ability requires a board card'); }
    return value;
}
export function requireOpponent(player: Player): Player {
    const opponent = player.getOpponent();
    const actualPlayer = player.game.getPlayers().find(candidate => candidate === opponent);
    if(!actualPlayer) { throw new TypeError('This card ability requires an opposing player'); }
    return actualPlayer;
}
export function requireAbility<Ability>(context: {ability?: Ability}): NonNullable<Ability> {
    if(context.ability == null) { throw new TypeError('This card effect requires its resolving ability'); }
    return context.ability;
}
export function requirePull(context: {pull?: PullInfo}): PullInfo & {pulledSuit: NonNullable<PullInfo['pulledSuit']>} {
    if(!context.pull) { throw new TypeError('This card ability requires a resolved pull'); }
    const suit = context.pull.pulledSuit;
    if(typeof suit !== 'string') { throw new TypeError('This card ability requires its resolved pull suit'); }
    return Object.assign(context.pull, {pulledSuit: suit});
}
export function requireShootout(game: Game) {
    if(!game.shootout) { throw new TypeError('This card ability requires an active shootout'); }
    return game.shootout;
}
