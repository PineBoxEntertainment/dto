import { requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
class JamesBogue extends DudeCard {
    static code = '25026';
    setupCardAbilities() {
        this.reaction({
            title: 'React: James Bogue',
            when: {
                onTakenCasualties: event => this.isParticipating() &&
                    this.controller.equals(event.player) && event.casualtiesTaken.length
            },
            message: context => this.game.addMessage('{0} uses {1} to give him +1 bullets', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.untilEndOfShootoutPhase(resolvedAbility, ability => ({
                    match: this,
                    effect: ability.effects.modifyBullets(1)
                }));
            }
        });
    }
}
export = JamesBogue;
