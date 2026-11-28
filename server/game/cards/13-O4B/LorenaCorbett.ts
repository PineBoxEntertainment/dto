import { isCardAbilityContext, requireCard, requireDude, requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class LorenaCorbett extends DudeCard {
    static code = '21020';
    setupCardAbilities() {
        this.action({
            title: 'Lorena Corbett',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose an opposing dude',
                cardCondition: { location: 'play area', controller: 'opponent' },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} and chooses {2} who is considered to have a minimum grit of 11', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.setGritFunc((grit, context) => {
                            if (context && typeof context === 'object' && 'player' in context && context.player === this.controller && isCardAbilityContext(context)) {
                                return grit < 11 ? 11 : grit;
                            }
                            return grit;
                        })
                    ]
                }));
                const mysticalGoods = this.getAttachmentsByKeywords(['mystical']);
                if (mysticalGoods && mysticalGoods.length > 0) {
                    resolvedAbility.selectAnotherTarget(context.player, context, {
                        activePromptTitle: 'Select mystical goods',
                        waitingPromptTitle: 'Waiting for opponent to select mystical goods',
                        cardCondition: card => mysticalGoods.some(goods => goods === card),
                        cardType: 'goods',
                        gameAction: 'boot',
                        onSelect: (player, card) => {
                            const selectedCard = requireCard(card);
                            this.game.resolveGameAction(GameActions.bootCard({ card: selectedCard }), context).thenExecute(() => {
                                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context).thenExecute(() => {
                                    this.game.addMessage('{0} uses {1} and boots {2} to boot {3}', context.player, this, selectedCard, chosenTarget);
                                });
                            });
                            return true;
                        },
                        source: this
                    });
                }
            }
        });
    }
}
export = LorenaCorbett;
