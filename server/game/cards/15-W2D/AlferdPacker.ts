import { requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class AlferdPacker extends DudeCard {
    static code = '23025';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Alferd Packer',
            playType: ['shootout'],
            condition: () => this.isParticipating(),
            triggeringPlayer: 'any',
            repeatable: true,
            cost: ability.costs.payGhostRock(3),
            message: context => this.game.addMessage('{0} uses {1} and pays 3 GR to have him join their posse', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this,
                    effect: ability.effects.takeControl(context.player)
                }));
            }
        });
    }
}
export = AlferdPacker;
