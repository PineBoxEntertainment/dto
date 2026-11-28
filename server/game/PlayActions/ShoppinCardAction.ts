import type {StandardPlayProperties, StandardPlayContext} from '../types/standardPlay.js';
import PhaseNames = require('../Constants/PhaseNames.js');
import PlayingTypes = require('../Constants/PlayingTypes.js');
import PutIntoPlayCardAction = require('./PutIntoPlayCardAction.js');

class ShoppinCardAction extends PutIntoPlayCardAction {
    title: string;
    constructor(targetLocationUuid = '', targetProperties?: StandardPlayProperties['targetProperties']) {
        super({
            playType: PlayingTypes.Shoppin,
            abilitySourceType: 'game',
            targetLocationUuid,
            targetProperties
        });
        this.title = 'Play';
    }

    isAction() {
        return true;
    }

    meetsRequirements(context: StandardPlayContext) {
        if(!super.meetsRequirements(context)) {
            return false;
        }
        return context.game.currentPhase === PhaseNames.HighNoon;
    }
}

export = ShoppinCardAction;
