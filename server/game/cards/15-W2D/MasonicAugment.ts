import { requireCard, requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
class MasonicAugment extends ActionCard {
    static code = '23054';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon/Shootout: Masonic Augment',
            playType: ['noon', 'shootout'],
            cost: ability.costs.discardFromPlay(card => card.getType() === 'spell' &&
                card.controller === this.controller &&
                card.owner === this.controller),
            target: {
                activePromptTitle: 'Choose your dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => isDudeCard(card) && (!this.game.shootout ||
                        card.isParticipating())
                },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.modifyBullets(1),
                        ability.effects.modifyInfluence(1)
                    ]
                }));
                if (context.costs.savedCardsInfo?.length && !context.costs.savedCardsInfo[0].booted) {
                    const spellCost = Number(requireCard(context.costs.discardFromPlay).getPrintedStat('cost'));
                    context.player.modifyGhostRock(spellCost);
                    this.game.addMessage('{0} uses {1} and discards {2} to give {3} +1 bullets and +1 influence and gains {4} GR', context.player, this, context.costs.discardFromPlay, chosenTarget, spellCost);
                }
                else {
                    this.game.addMessage('{0} uses {1} and discards {2} to give {3} +1 bullets and +1 influence', context.player, this, context.costs.discardFromPlay, chosenTarget);
                }
            }
        });
    }
}
export = MasonicAugment;
