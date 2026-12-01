import { requireDudes } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class DeadwoodDick extends DudeCard {
    static code = '23006';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Cheatin\' Resolution: Deadwood Dick',
            playType: ['cheatin resolution'],
            cost: [
                ability.costs.choose({
                    'Boot Dick': ability.costs.bootSelf(),
                    'Boot Dick\'s Horse': ability.costs.boot(card => card.parent === this &&
                        card.hasKeyword('horse'))
                })
            ],
            target: {
                activePromptTitle: 'Choose dudes to send home',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => isDudeCard(card) && (card.hasHorse())
                },
                cardType: ['dude'],
                multiSelect: true,
                numCards: 0,
                gameAction: () => this.controller.isCheatin() ? ['sendHome', 'boot'] : 'sendHome'
            },
            handler: context => {
                const chosenTarget = requireDudes(context.target);
                const movedDudes: DudeCard[] = [];
                const action = GameActions.simultaneously(chosenTarget.map(card => GameActions.sendHome({
                    card,
                    options: { needToBoot: context.player.isCheatin() }
                }).thenExecute(() => movedDudes.push(card))));
                this.game.resolveGameAction(action, context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to send {2} home{3}', context.player, this, movedDudes, context.player.isCheatin() ? ' booted' : '');
                });
            }
        });
    }
}
export = DeadwoodDick;
