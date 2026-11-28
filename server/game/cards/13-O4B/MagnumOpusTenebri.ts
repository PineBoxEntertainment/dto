import { requireCard, requireDude, requireAbility, requireShootout } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class MagnumOpusTenebri extends GoodsCard {
    static code = '21044';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            location: 'any',
            condition: () => true,
            match: card => card.location === 'play area' && card.hasKeyword('huckster'),
            effect: ability.effects.canPerformSkillUsing('huckster', card => card === this)
        });
        this.action({
            title: 'Shootout: Magnum Opus Tenebri',
            playType: ['shootout'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.bootParent()
            ],
            target: {
                activePromptTitle: 'Choose a dude to send home',
                choosingPlayer: 'current',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    participating: true,
                    condition: (card, context) => this.game.shootout &&
                        Number(requireCard(card).value) < this.game.shootout.getPosseStat(context.player, 'bullets')
                },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                const difference = requireShootout(this.game).getPosseStat(context.player, 'bullets') - Number(chosenTarget.value);
                if (difference < 4) {
                    requireShootout(this.game).sendHome(chosenTarget, context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} and boots {2} to send {3} home booted', context.player, this, this.parent, chosenTarget);
                    });
                }
                else {
                    resolvedAbility.selectAnotherTarget(context.player, context, {
                        activePromptTitle: 'Select an Abomination to ace',
                        waitingPromptTitle: 'Waiting for opponent to select Abomination',
                        cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                            card.controller.equals(context.player) &&
                            card.hasKeyword('abomination')),
                        cardType: 'dude',
                        gameAction: 'ace',
                        onSelect: (player, card) => {
                            const selectedCard = requireDude(card);
                            this.game.resolveGameAction(GameActions.aceCard({ card: selectedCard }), context).thenExecute(() => {
                                this.game.resolveGameAction(GameActions.aceCard({ card: chosenTarget }), context).thenExecute(() => {
                                    this.game.addMessage('{0} uses {1}, boots {2} and aces {3} to ace {4}', player, this, this.parent, selectedCard, chosenTarget);
                                });
                            });
                            return true;
                        },
                        onCancel: player => {
                            requireShootout(this.game).sendHome(chosenTarget, context).thenExecute(() => {
                                this.game.addMessage('{0} uses {1} and boots {2} to send {3} home booted', player, this, this.parent, chosenTarget);
                            });
                        },
                        source: this
                    });
                }
            }
        });
    }
}
export = MagnumOpusTenebri;
