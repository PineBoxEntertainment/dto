import type { PutIntoPlayOptions } from '../types/movementActions.js';
import type { PutIntoPlayProperties } from '../types/movementActions.js';


import PlayingTypes = require('../Constants/PlayingTypes.js');
import GameAction = require('./GameAction.js');

class PutIntoPlay extends GameAction<PutIntoPlayProperties> {
    constructor() {
        super('putIntoPlay');
    }

    canChangeGameState({ player, card, params = {} }: PutIntoPlayProperties) {
        player = player || card.controller;
        return card.location !== 'play area' &&
            player.canPutIntoPlay(card, this.getDefaultParams(params));
    }

    createEvent({ player, card, params = {} }: PutIntoPlayProperties) {
        player = player || card.controller;
        return this.event('onCardPutIntoPlay', { player, card, options: this.getDefaultParams(params) }, event => {
            event.player.putIntoPlay(event.card, event.options);
        });
    }

    getDefaultParams(params: PutIntoPlayOptions) {
        const defaultParams = {
            targetLocationUuid: params.targetLocationUuid || '',
            playingType: params.playingType || PlayingTypes.Play,
            context: params.context || {}
        };
        return Object.assign(params, defaultParams);
    }
}

export = new PutIntoPlay();
