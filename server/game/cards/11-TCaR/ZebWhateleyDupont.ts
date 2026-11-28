import { findOpponent, requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import Factions = require('../../Constants/Factions.js');
import DudeCard = require('../../dudecard.js');
class ZebWhateleyDupont extends DudeCard {
    static code = '19009';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.controller.getFaction() === Factions.Fearmongers,
            match: this,
            effect: ability.effects.setAsStud()
        });
        this.persistentEffect({
            condition: context => this.controller.getFaction() === Factions.Fearmongers && this.opposingHighGritDude(context),
            match: this,
            effect: [
                ability.effects.setMinBullets(2),
                ability.effects.cannotBeSetToDraw()
            ]
        });
    }
    opposingHighGritDude(context: unknown) {
        if (!this.game.shootout) {
            return false;
        }
        const opposingPosse = requireShootout(this.game).getPosseByPlayer(findOpponent(this.controller));
        if (!opposingPosse) {
            return false;
        }
        return opposingPosse.getDudes(dude => Number(dude.getGrit(context)) >= 11).length;
    }
}
export = ZebWhateleyDupont;
