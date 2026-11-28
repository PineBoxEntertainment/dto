import { requireDude } from '../../types/cardScripts.js';
import { requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import PhaseNames = require('../../Constants/PhaseNames.js');
import DudeCard = require('../../dudecard.js');
class BenjaminWashington extends DudeCard {
    static code = '09003';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'Benjamin Washington',
            grifter: true,
            cost: ability.costs.bootSelf(),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                context.player.discardFromHand(0, discarded => {
                    resolvedAbility.selectAnotherTarget(context.player, context, {
                        activePromptTitle: `Choose ${discarded.length} cards`,
                        cardCondition: {
                            location: 'play area',
                            controller: 'current'
                        },
                        multiSelect: true,
                        numCards: discarded.length,
                        cardType: 'dude',
                        onSelect: (player, dudes) => {
                            if (!Array.isArray(dudes)) {
                                throw new TypeError('This selection requires a card collection');
                            }
                            const selectedDudes = dudes.map(requireDude);
                            this.untilEndOfPhase(resolvedAbility, ability => ({
                                match: selectedDudes,
                                effect: ability.effects.modifyUpkeep(-2)
                            }), PhaseNames.Upkeep);
                            this.game.addMessage('{0} uses {1} and discards {2} to give {3} -2 upkeep until High Noon', player, this, discarded, selectedDudes);
                            return true;
                        },
                        source: this,
                        context
                    });
                }, {}, context);
                context.player.drawCardsToHand(1, context);
                this.game.addMessage('{0} uses {1} to draw a card', context.player, this);
            }
        });
    }
}
export = BenjaminWashington;
