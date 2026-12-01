import type DrawCard = require('../drawcard.js');
import type {StandardPlayProperties, StandardPlayCallback, PlayTarget, StandardPlayContext} from '../types/standardPlay.js';
import type {TargetProperties} from '../types/prompts.js';
import type Player = require('../player.js');
import type {PlayingType} from '../types/reducers.js';
import PlayingTypes = require('../Constants/PlayingTypes.js');
import PutIntoPlayCardAction = require('./PutIntoPlayCardAction.js');
import ShoppinCardAction = require('./ShoppinCardAction.js');

const defaultProperties: StandardPlayProperties = {
    playType: PlayingTypes.Ability,
    abilitySourceType: 'card',
    targetLocationUuid: ''
};

const StandardActions = {
    shoppin(card: DrawCard, targetLocationUuid?: string) {
        const targetProperties = ['goods', 'spell'].some(type => type === card.getType()) ?
            attTargetProperties(card, targetLocationUuid, PlayingTypes.Shoppin) : undefined;
        return new ShoppinCardAction(targetLocationUuid, targetProperties);
    },

    putIntoPlay(properties: StandardPlayProperties, callback?: StandardPlayCallback) {
        return new PutIntoPlayCardAction(properties, callback);
    },

    putIntoPlayAtLocation(targetLocationUuid: string, callback?: StandardPlayCallback) {
        return new PutIntoPlayCardAction(Object.assign(defaultProperties, { targetLocationUuid }), callback);
    },

    putIntoPlayWithReduction(reduceAmount: number, minimum?: number, callback?: StandardPlayCallback) {
        return new PutIntoPlayCardAction(Object.assign(defaultProperties, { reduceAmount, minimum }), callback);
    }
};

function isPhysicalTarget(card: PlayTarget): card is DrawCard {
    return typeof Reflect.get(card.controller, 'canAttach') === 'function';
}

function attTargetProperties(attachment: DrawCard, targetLocationUuid: string | undefined, playingType: PlayingType): TargetProperties<PlayTarget, Player, StandardPlayContext> {
    return {
        activePromptTitle: 'Select target for attachment',
        cardCondition: card => isPhysicalTarget(card) && card.controller.canAttach(attachment, card, playingType) &&
            (!targetLocationUuid || targetLocationUuid === card.gamelocation)
    };
}

export = StandardActions;
