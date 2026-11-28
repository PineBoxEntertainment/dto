/* global jasmine */
/* eslint camelcase: 0, no-invalid-this: 0 */

import BaseCard = require('../../server/game/basecard.js');
import Game = require('../../server/game/game.js');
import Player = require('../../server/game/player.js');

// Add custom toString methods for better Jasmine output
function formatObject(...keys: string[]) {
    return function(this: object) {
        const properties = Object.entries(this).filter(pair => keys.includes(pair[0]));
        const formattedProperties = properties.map(([key, value]) => key + ': ' + jasmine.pp(value));
        return this.constructor.name + '({ ' + formattedProperties.join(', ') + ' })';
    };
}

BaseCard.prototype.toString = formatObject('title', 'location');
Player.prototype.toString = formatObject('name');

Game.prototype.toString = function() {
    return 'Game';
};
