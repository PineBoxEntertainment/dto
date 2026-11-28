import Shootout = require('../../server/game/gamesteps/shootout.js');
import type Game from '../../server/game/game.js';
import type DudeCard from '../../server/game/dudecard.js';

export function shootout(game: Game, leader: DudeCard) {
    game.playersAndSpectators[leader.controller.name] = leader.controller;
    return new Shootout(game, 'high noon', leader, leader, {isJob: true, isSimulation: true});
}
