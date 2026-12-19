import { requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');

class PetuniaMallard extends DudeCard {
    static code = '26020';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.game.shootout && this.isParticipating(),
            match: this,
            effect: ability.effects.dynamicInfluence(() => this.getHighestPosseBullets())
        });
    }
    getHighestPosseBullets() {
        if(!this.game.shootout) {
            return 0;
        }

        const posse = requireShootout(this.game).getPosseByPlayer(this.controller);

        if(posse && posse.getDudes().length > 0) {
            const highest = posse.getDudes().map(dude => dude.bullets ?? 0).reduce((a, b) => {
                return Math.max(a, b);
            }, 0);
            return highest;
        }
        return 0;
    }
}

export = PetuniaMallard;
