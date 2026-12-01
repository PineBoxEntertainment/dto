import { incomingPlayType } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class VirginiaAnnEarp extends DudeCard {
    static code = '20030';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.isParticipating(),
            match: this.game.getPlayers(),
            effect: [
                ability.effects.cannotModifyHandRanks(this, context => ['shootout', 'resolution', 'react'].some(type => type === incomingPlayType(context)))
            ]
        });
    }
}
export = VirginiaAnnEarp;
