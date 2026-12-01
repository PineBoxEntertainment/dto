import Game = require('../../server/game/game.js');
import Player = require('../../server/game/player.js');
import DrawCard = require('../../server/game/drawcard.js');
import DudeCard = require('../../server/game/dudecard.js');
import type {CoreGameDetails, CoreGameOptions} from '../../server/game/types/core.js';
import type {EngineCardData} from '../../server/game/types/physicalCards.js';
import {spyMethods, type MethodKeys} from './spies.js';

export function game(details: Partial<CoreGameDetails> = {}, options: CoreGameOptions = {}) {
    return new Game({id: 'fixture', name: 'Test game', owner: {username: 'Player'}, ...details}, options);
}
export function player(currentGame = game(), name = 'Player') {
    return new Player(name.toLowerCase(), {username: name, settings: {}}, true, currentGame);
}
export function card(owner = player(), data: EngineCardData = {}) {
    return new DrawCard(owner, {code: 'fixture', title: 'Fixture card', type_code: 'dude', ...data});
}
export function spiedCard<const Keys extends MethodKeys<DrawCard>>(methods: readonly Keys[]) {
    return spyMethods(card(), methods);
}
export function spiedPlayer<const Keys extends MethodKeys<Player>>(methods: readonly Keys[]) {
    return spyMethods(player(), methods);
}
export function spiedGame<const Keys extends MethodKeys<Game>>(methods: readonly Keys[]) {
    return spyMethods(game(), methods);
}
export function spiedDude<const Keys extends MethodKeys<DudeCard>>(methods: readonly Keys[]) {
    return spyMethods(new DudeCard(player(), {code: 'fixture-dude', title: 'Fixture dude', type_code: 'dude'}), methods);
}
