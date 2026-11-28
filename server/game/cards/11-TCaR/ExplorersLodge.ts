import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class ExplorersLodge extends DeedCard {
    static code = '19024';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Explorer\'s Lodge',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select a dude here',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => isDudeCard(card) && (card.gamelocation === this.uuid)
                },
                cardType: ['dude'],
                gameAction: ['moveDude', 'boot']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to move {2} to Town Square booted', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.moveDude({
                    card: chosenTarget,
                    targetUuid: this.game.townsquare.uuid,
                    options: {
                        needToBoot: true
                    }
                }), context);
                if (context.player.getSpendableGhostRock() >= 2) {
                    this.game.promptForYesNo(chosenTarget.owner, {
                        title: `Do you want to pay 2 GR to unboot ${chosenTarget.title} ?`,
                        onYes: player => {
                            player.spendGhostRock(2);
                            this.game.resolveGameAction(GameActions.unbootCard({ card: chosenTarget }), context).thenExecute(() => {
                                this.game.addMessage('{0} pays 2 GR to unboot {1} who just left the {2}', player, chosenTarget, this);
                            });
                        },
                        source: this
                    });
                }
            }
        });
    }
}
export = ExplorersLodge;
