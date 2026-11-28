import { requireContext, requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class Bedazzle extends SpellCard {
    static code = '20043';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Bedazzle',
            playType: 'cheatin resolution',
            cost: ability.costs.bootSelf(),
            difficulty: 3,
            choosePlayer: true,
            onSuccess: (context) => {
                const resolvedAbility = requireAbility(context);
                if (requireContext(context.chosenPlayer).modifyRank(-2, context)) {
                    this.game.addMessage('{0} uses {1} to lower {2}\'s draw hand by 2 ranks; Current rank is {3}', context.player, this, context.chosenPlayer, requireContext(context.chosenPlayer).getTotalRank());
                }
                if (this.game.shootout) {
                    resolvedAbility.selectAnotherTarget(context.player, context, {
                        activePromptTitle: 'Choose opposing dude to bedazzle',
                        cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                            card.controller === context.player.getOpponent() &&
                            card.isParticipating()),
                        cardType: 'dude',
                        onSelect: (p, dazzlee) => {
                            const selectedDazzlee = requireDude(dazzlee);
                            const dazzleAmount = Number(selectedDazzlee.bullets);
                            this.applyAbilityEffect(resolvedAbility, ability => ({
                                match: selectedDazzlee,
                                effect: ability.effects.modifyBullets(-dazzleAmount)
                            }));
                            this.game.addMessage('{0} gives {1} -{2} bullets with the {3}', context.player, selectedDazzlee, dazzleAmount, this);
                        },
                        source: this
                    });
                }
            },
        });
    }
}
export = Bedazzle;
