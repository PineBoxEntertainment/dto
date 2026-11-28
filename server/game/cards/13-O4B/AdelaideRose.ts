import { requireCard, requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class AdelaideRose extends DudeCard {
    static code = '21029';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Adelaide Rose',
            playType: ['shootout'],
            cost: ability.costs.boot(card => card.parent === this &&
                card.hasKeyword('gadget')),
            target: {
                activePromptTitle: 'Choose opposing dude',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude'],
                gameAction: 'decreaseBullets'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} and boots {2} to give {3} -1 bullets', context.player, this, requireCard(context.costs.boot), chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.modifyBullets(-1)
                }));
                if (requireCard(context.costs.boot).hasKeyword('experimental')) {
                    resolvedAbility.selectAnotherTarget(context.player, context, {
                        activePromptTitle: 'Choose your dude',
                        cardCondition: card => isDudeCard(card) && (card.isParticipating() &&
                            card.controller === context.player),
                        cardType: 'dude',
                        onSelect: (player, card) => {
                            const selectedCard = requireDude(card);
                            this.applyAbilityEffect(resolvedAbility, ability => ({
                                match: selectedCard,
                                effect: ability.effects.modifyBullets(1)
                            }));
                            this.game.addMessage('{0} uses {1} to give {2} +1 bullets', player, this, selectedCard);
                            return true;
                        },
                        source: this
                    });
                }
            }
        });
    }
}
export = AdelaideRose;
