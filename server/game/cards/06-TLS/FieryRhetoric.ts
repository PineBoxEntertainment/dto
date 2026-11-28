import { requireContext, requireDude, requireAbility } from '../../types/cardScripts.js';
import { requireBoardCard } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class FieryRhetoric extends SpellCard {
    static code = '10028';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellJobAction({
            title: 'Noon: Fiery Rhetoric',
            playType: ['noon'],
            difficulty: 6,
            jobProperties: {
                cost: ability.costs.bootParent(),
                target: 'townsquare',
                message: context => {
                    const chosenTarget = requireBoardCard(context.target);
                    return this.game.addMessage('{0} plays {1} on {2}', context.player, this, chosenTarget);
                },
                onSuccess: (job, jobContext) => {
                    const context = requireContext(jobContext);
                    const numOfWantedDudes = this.game.getNumberOfCardsInPlay(card => card.controller !== context.player &&
                        isDudeCard(card) &&
                        card.isWanted());
                    this.applyAbilityEffect(requireAbility(context), ability => ({
                        match: requireDude(this.parent),
                        effect: ability.effects.modifyControl(numOfWantedDudes)
                    }));
                    if (numOfWantedDudes) {
                        this.game.addMessage('{0} uses {1} to give {2} +{3} CP until the end of the day', context.player, this, this.parent, numOfWantedDudes);
                    }
                    else {
                        this.game.addMessage('{0} uses {1}, but there are no opposing wanted dudes', context.player, this);
                    }
                }
            },
        });
    }
}
export = FieryRhetoric;
