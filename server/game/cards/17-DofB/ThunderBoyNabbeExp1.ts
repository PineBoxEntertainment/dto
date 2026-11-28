import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class ThunderBoyNabbeExp1 extends DudeCard {
    static code = '25019';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: "Thunder Boy" Nabbe Exp 1',
            playType: ['shootout'],
            cost: [
                ability.costs.boot(card => (card.equals(this) || card.hasKeyword('blessed')) &&
                    card.isParticipating())
            ],
            target: {
                activePromptTitle: 'Select dude to set to draw',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    participating: true,
                    wanted: true
                },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.setAsDraw()
                }));
                if (this.equals(requireDude(context.costs.boot))) {
                    this.game.addMessage('{0} uses {1} and boots himself to make {2} a draw', context.player, this, chosenTarget);
                }
                else {
                    this.game.addMessage('{0} uses {1} and boots {2} to make {3} a draw', context.player, this, context.costs.boot, chosenTarget);
                }
            }
        });
    }
}
export = ThunderBoyNabbeExp1;
