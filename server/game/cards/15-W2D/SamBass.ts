import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class SamBass extends DudeCard {
    static code = '23021';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'any',
            condition: () => this.isParticipating(),
            effect: [
                ability.effects.increaseCost({
                    playingTypes: 'play',
                    amount: 1,
                    match: (card, context) => card.getType() === 'action' &&
                        context && context.ability &&
                        context.ability.playTypePlayed() === 'cheatin resolution'
                })
            ]
        });
    }
}
export = SamBass;
