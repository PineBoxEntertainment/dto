import { requireAbility } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import { isDudeCard } from '../../types/physicalCards.js';
import ActionCard = require('../../actioncard.js');
class AsNatureAndGodIntended extends ActionCard {
    static code = '23050';
    setupCardAbilities() {
        this.action({
            title: 'As Nature and God Intended',
            playType: ['shootout'],
            message: context => this.game.addMessage(' {0} uses {1} to disable all Weapons and make all Kung Fu dudes studs until end of this shootout round', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                // All Weapons lose their bullet bonuses, traits, and Shootout abilities until the end of this round of the shootout.
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onShootoutRoundFinished: () => true
                    },
                    condition: () => this.game.shootout,
                    match: card => card instanceof DrawCard && card.getType() === 'goods' && card.hasKeyword('weapon') && card.parent && card.parent.isParticipating(),
                    targetController: 'any',
                    effect: [
                        ability.effects.traitBlank,
                        ability.effects.bulletBonusBlank,
                        ability.effects.cannotTriggerCardAbilities(ability => 'playType' in ability && ability.playType && ability.playType.includes('shootout'))
                    ]
                }), context.causedByPlayType);
                // Dudes with Kung Fu are studs until the end of this round of the shootout.
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onShootoutRoundFinished: () => true
                    },
                    condition: () => this.game.shootout,
                    targetController: 'any',
                    match: card => isDudeCard(card) && card.hasKeyword('kung fu') && card.isParticipating(),
                    effect: ability.effects.setAsStud()
                }), context.causedByPlayType);
            }
        });
    }
}
export = AsNatureAndGodIntended;
