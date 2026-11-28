import { requireCard } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class FaithfulHound2 extends GoodsCard {
    static code = '24153';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Faithful Hound',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a goods',
                cardCondition: { location: 'play area', controller: 'opponent', condition: card => card instanceof DrawCard && card.parent?.isParticipating() },
                cardType: ['goods']
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                context.player.handlePull({
                    successCondition: pulledValue => pulledValue < Number(chosenTarget.value),
                    successHandler: () => {
                        if (chosenTarget.allowGameAction('discard', context)) {
                            this.game.promptForYesNo(context.player, {
                                title: `Do you want to discard ${this.title} to discard ${chosenTarget.title} ?`,
                                onYes: player => {
                                    this.game.resolveGameAction(GameActions.discardCard({ card: this }), context).thenExecute(() => {
                                        this.game.resolveGameAction(GameActions.discardCard({ card: chosenTarget }), context).thenExecute(() => {
                                            this.game.addMessage('{0} uses {1} and discards it to discard {2}', player, this, chosenTarget);
                                        });
                                    });
                                },
                                onNo: player => {
                                    this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context).thenExecute(() => {
                                        this.game.addMessage('{0} uses {1} to boot {2}', player, this, chosenTarget);
                                    });
                                }
                            });
                        }
                    },
                    failHandler: () => {
                        this.game.addMessage('{0} uses {1} and tries to discard/boot {2}, but fails', context.player, this, chosenTarget);
                    },
                    source: this
                }, context);
            }
        });
    }
}
export = FaithfulHound2;
