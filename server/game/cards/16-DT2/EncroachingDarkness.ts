import { requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import OutfitCard = require('../../outfitcard.js');
class EncroachingDarkness extends OutfitCard {
    static code = '24005';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'current',
            effect: ability.effects.reduceFirstCardCostEachRound(1, card => card.location === 'hand' &&
                isDudeCard(card) &&
                card.hasKeyword('abomination'))
        });
        this.action({
            title: 'Noon: Encroaching Darkness',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.boot(card => card.location === 'play area' &&
                    isDudeCard(card))
            ],
            handler: context => {
                const resolvedAbility = requireAbility(context);
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Choose an opposing dude',
                    waitingPromptTitle: 'Waiting for opponent to select a dude',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                        card.controller !== this.controller &&
                        Number(card.value) < Number(requireDude(context.costs.boot).value) &&
                        card.isInSameLocation(requireDude(context.costs.boot))),
                    cardType: 'dude',
                    onSelect: (player, card) => {
                        const selectedCard = requireDude(card);
                        this.applyAbilityEffect(resolvedAbility, ability => ({
                            match: selectedCard,
                            effect: ability.effects.modifyInfluence(-1)
                        }));
                        if (requireDude(context.costs.boot).hasKeyword('abomination')) {
                            this.applyAbilityEffect(resolvedAbility, ability => ({
                                match: selectedCard,
                                effect: ability.effects.modifyBullets(-1)
                            }));
                            this.game.addMessage('{0} uses {1} and boots {2} to reduce {3}\'s influence and bullets by 1', player, this, context.costs.boot, selectedCard);
                        }
                        else {
                            this.game.addMessage('{0} uses {1} and boots {2} to reduce {3}\'s influence by 1', player, this, context.costs.boot, selectedCard);
                        }
                        return true;
                    }
                });
            }
        });
    }
}
export = EncroachingDarkness;
