import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class TheEvidence extends GoodsCard {
    static code = '04014';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Reduce bounty to 0',
            playType: 'noon',
            target: {
                activePromptTitle: 'Select dude to be exonerated',
                cardCondition: { location: 'play area', wanted: true },
                cardType: 'dude',
                gameAction: 'removeBounty'
            },
            message: context => this.game.addMessage('{0} plays {1} on {2} to reduce their bounty to 0', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.removeBounty({ card: chosenTarget, options: { removeAll: true } }), context);
                context.player.discardCard(this);
            }
        });
        this.action({
            title: 'Raise bounty by 2',
            playType: 'noon',
            cost: ability.costs.payGhostRock(1),
            target: {
                activePromptTitle: 'Select dude to be suspected',
                cardCondition: { location: 'play area' },
                cardType: 'dude',
                gameAction: 'addBounty'
            },
            message: context => this.game.addMessage('{0} plays {1} on {2} to increase their bounty by 2', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.addBounty({ card: chosenTarget, amount: 2 }), context);
                this.game.resolveGameAction(GameActions.aceCard({ card: this }), context);
            }
        });
    }
}
export = TheEvidence;
