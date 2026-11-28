import { requireContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import Factions = require('../../Constants/Factions.js');
import DudeCard = require('../../dudecard.js');
class CoinneachKenCarn extends DudeCard {
    static code = '25029';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.isInTownSquare(),
            match: this,
            effect: [
                ability.effects.dynamicControl(() => this.factionsCheck())
            ]
        });
    }
    factionsCheck() {
        const dudes = this.controller.cardsInPlay.filter(card => isDudeCard(card));
        const factions: (string | undefined)[] = [];
        dudes.forEach(dude => {
            if (dude.gang_code[0] !== Factions.Drifters && !factions.includes(dude.gang_code[0])) {
                factions.push(dude.gang_code[0]);
            }
        });
        const multiFactionDudes = dudes.filter(dude => {
            const dudeMultiFactions = dude.gang_code.filter(code => code !== Factions.Drifters);
            // Preserve the legacy array-to-number comparison; do not change faction rules during migration.
            return Number(dudeMultiFactions) > 1;
        });
        let remainingMultiFactions: ((string | undefined)[] & {
            gang_code?: (string | undefined)[];
        })[] = [];
        for (const dude of multiFactionDudes) {
            const dudeFactions = dude.gang_code.filter(code => !factions.includes(code));
            if (dudeFactions.length > 1) {
                remainingMultiFactions.push(dudeFactions);
                continue;
            }
            if (dudeFactions.length === 1) {
                factions.push(dudeFactions[0]);
            }
        }
        for (const multiFaction of remainingMultiFactions) {
            const otherMultiFactions = remainingMultiFactions.filter(remainingMultiFaction => remainingMultiFaction !== multiFaction);
            let savedCode;
            for (const code of requireContext(multiFaction.gang_code)) {
                if (!factions.includes(code)) {
                    if (!this.includesInMultiFactions(code, otherMultiFactions)) {
                        factions.push(code);
                        remainingMultiFactions = otherMultiFactions;
                        break;
                    }
                    savedCode = code;
                }
            }
            if (savedCode) {
                factions.push(savedCode);
            }
        }
        return factions.length;
    }
    includesInMultiFactions(code: string | undefined, multiFactions: (string | undefined)[][]) {
        return multiFactions.find(multiFaction => multiFaction.includes(code));
    }
}
export = CoinneachKenCarn;
