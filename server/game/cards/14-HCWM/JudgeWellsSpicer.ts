import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class JudgeWellsSpicer extends DudeCard {
    static code = '22020';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Judge Wells Spicer',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose dude to send home',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: card => isDudeCard(card) && (card.gamelocation === this.gamelocation &&
                        Number(card.influence) < card.bounty)
                },
                cardType: ['dude'],
                gameAction: ['sendHome', 'boot']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.sendHome({ card: chosenTarget }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to send {2} home booted', context.player, this, chosenTarget);
                });
                this.game.promptForYesNo(chosenTarget.owner, {
                    title: `Do you want to reduce ${chosenTarget.title}'s bounty to 0?`,
                    onYes: player => {
                        this.game.resolveGameAction(GameActions.removeBounty({
                            card: chosenTarget,
                            options: { removeAll: true }
                        }), context).thenExecute(() => {
                            this.game.addMessage('{0} decides to remove all bounty from {1} after he was found guilty by {2}', player, chosenTarget, this);
                        });
                    },
                    source: this
                });
            }
        });
    }
}
export = JudgeWellsSpicer;
