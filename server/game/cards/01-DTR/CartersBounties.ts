import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class CartersBounties extends DeedCard {
    static code = '01073';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Carter\'s Bounties',
            playType: 'shootout:join',
            cost: ability.costs.bootSelf(),
            condition: () => this.game.shootout,
            target: {
                activePromptTitle: 'Select dude to join posse',
                cardCondition: { location: 'play area', condition: card => !card.isParticipating() },
                cardType: ['dude'],
                gameAction: 'joinPosse'
            },
            message: context => this.game.addMessage('{0} uses {1} to move {2} to posse.', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.joinPosse({ card: chosenTarget }), context);
            }
        });
    }
}
export = CartersBounties;
