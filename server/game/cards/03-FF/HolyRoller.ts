import { requireOpponent } from '../../types/cardScripts.js';
import { requireAbility, requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class HolyRoller extends SpellCard {
    static code = '05030';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Holy Roller',
            playType: 'shootout',
            cost: ability.costs.bootSelf(),
            difficulty: 6,
            onSuccess: context => {
                const resolvedAbility = requireAbility(context);
                const attachedDude = requireDude(this.parent);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: attachedDude,
                    effect: ability.effects.modifyBullets(1)
                }));
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onShootoutRoundFinished: () => true
                    },
                    match: attachedDude,
                    effect: ability.effects.cannotBeChosenAsCasualty(this, card => requireOpponent(requireDude(card).controller).getTotalRank() - requireDude(card).controller.getTotalRank() < 3)
                }));
                this.game.addMessage('{0} uses {1} to give {2} +1 bullets and they cannot be chosen as casualty unless {0} loses by 3 or more ranks', context.player, this, attachedDude);
            },
        });
    }
}
export = HolyRoller;
