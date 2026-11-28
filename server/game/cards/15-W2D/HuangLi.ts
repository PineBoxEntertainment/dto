import { requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class HuangLi extends DudeCard {
    static code = '23004';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Huang Li',
            playType: ['shootout'],
            cost: ability.costs.boot(card => card.controller === this.controller &&
                isDudeCard(card) &&
                card.isParticipating()),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                context.player.redrawFromHand(1, discarded => this.game.addMessage('{0} uses {1} to discard {2} and draw a card', context.player, this, discarded), { source: this }, context);
                if (requireDude(context.costs.boot).hasKeyword('blessed')) {
                    resolvedAbility.selectAnotherTarget(context.player, context, {
                        activePromptTitle: 'Choose a dude to unboot',
                        cardCondition: {
                            location: 'play area',
                            controller: 'current',
                            participating: true,
                            booted: true
                        },
                        cardType: 'dude',
                        gameAction: 'unboot',
                        onSelect: (player, card) => {
                            const selectedCard = requireDude(card);
                            this.game.resolveGameAction(GameActions.unbootCard({ card: selectedCard }), context).thenExecute(() => {
                                this.game.addMessage('{0} uses {1} to unboot {2}', player, this, selectedCard);
                            });
                            return true;
                        },
                        source: this,
                        context
                    });
                }
                if (requireDude(context.costs.boot).hasKeyword('abomination')) {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: this,
                        effect: ability.effects.modifyBullets(2)
                    }));
                    this.game.addMessage('{0} uses {1} to give him +2 bullets', context.player, this);
                }
                if (requireDude(context.costs.boot).hasKeyword('kung fu')) {
                    resolvedAbility.selectAnotherTarget(context.player, context, {
                        activePromptTitle: 'Choose a dude to boot',
                        cardCondition: {
                            location: 'play area',
                            controller: 'opponent',
                            participating: true,
                            booted: false
                        },
                        cardType: 'dude',
                        gameAction: 'boot',
                        onSelect: (player, card) => {
                            const selectedCard = requireDude(card);
                            this.game.resolveGameAction(GameActions.bootCard({ card: selectedCard }), context).thenExecute(() => {
                                this.game.addMessage('{0} uses {1} to boot {2}', player, this, selectedCard);
                            });
                            return true;
                        },
                        source: this,
                        context
                    });
                }
            }
        });
    }
}
export = HuangLi;
