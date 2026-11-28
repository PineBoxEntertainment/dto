import Game = require('../../server/game/game.js');
import Player = require('../../server/game/player.js');
import type {CoreGameDetails} from '../../server/game/types/core.js';

export function game(details: Partial<CoreGameDetails> = {}) {
    return new Game({id: 'fixture', name: 'Test game', owner: {username: 'Player'}, ...details});
}
export function player(currentGame = game(), name = 'Player') {
    return new Player(name.toLowerCase(), {username: name, settings: {}}, true, currentGame);
}
