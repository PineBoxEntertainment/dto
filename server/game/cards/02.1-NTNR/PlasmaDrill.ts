import { requireCard, requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
import GameActions = require('../../GameActions/index.js');
class PlasmaDrill extends GoodsCard {
    static code = '02015';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Plasma Drill',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.payGhostRock(1),
                ability.costs.bootParent()
            ],
            target: {
                activePromptTitle: 'Select deed to drill with plasma',
                cardCondition: { location: 'play area', controller: 'any', condition: card => this.parent && card.isAdjacent(this.parent.gamelocation)
                },
                cardType: ['deed'],
                gameAction: 'discard'
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                const attachedDude = requireDude(this.parent);
                const thestakes = Number(chosenTarget.currentProduction);
                const theowner = chosenTarget.owner;
                if (thestakes > 0) {
                    const plasmatizeIt = () => this.game.resolveGameAction(GameActions.discardCard({ card: chosenTarget }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1}\'s {2} to turn {3} to slag', context.player, attachedDude, this, chosenTarget);
                    });
                    if (theowner.getSpendableGhostRock() >= thestakes) {
                        context.game.promptForYesNo(theowner, {
                            title: `Do you want to pay ${thestakes} GR to save ${chosenTarget.title}?`,
                            onYes: () => {
                                theowner.spendGhostRock(thestakes);
                                this.game.addMessage('{0} uses {1}\'s {2} on {3}, {4} pays {5} GR to save it', context.player, attachedDude, this, chosenTarget, theowner, thestakes);
                            },
                            onNo: () => plasmatizeIt(),
                            source: this
                        });
                    }
                    else {
                        plasmatizeIt();
                    }
                }
                else {
                    this.game.addMessage('{0} uses {1} on {2} for no discernible reason', context.player, this, chosenTarget);
                }
            }
        });
    }
}
export = PlasmaDrill;
