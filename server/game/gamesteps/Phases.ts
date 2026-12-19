import ProductionPhase = require('./productionphase.js');
import SetupPhase = require('./setupphase.js');
import GamblingPhase = require('./gamblingphase.js');
import UpkeepPhase = require('./upkeepphase.js');
import HighNoonPhase = require('./highnoonphase.js');
import SundownPhase = require('./sundownphase.js');
import NightfallPhase = require('./nightfallphase.js');
import type {PhaseCard, PhasePlayer, PhaseGame} from '../types/phases.js';

class Phases {
    nameToStepIndex = {
        setup: SetupPhase, gambling: GamblingPhase, production: ProductionPhase, upkeep: UpkeepPhase,
        highnoon: HighNoonPhase, sundown: SundownPhase, nightfall: NightfallPhase
    };

    names(): Exclude<keyof Phases['nameToStepIndex'], 'setup'>[] {
        return ['gambling', 'production', 'upkeep', 'highnoon', 'sundown', 'nightfall'];
    }

    createStep<Card extends PhaseCard, Player extends PhasePlayer<Card>, Game extends PhaseGame<Card, Player>>(
        name: keyof Phases['nameToStepIndex'], game: Game) {
        const stepClass = this.nameToStepIndex[name];
        return new stepClass<Card, Player, Game>(game);
    }
}
export = new Phases();
