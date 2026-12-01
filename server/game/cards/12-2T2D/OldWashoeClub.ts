import { requireDude, requireCard } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class OldWashoeClub extends DeedCard {
    static code = '20036';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Send A-dude home booted',
            cost: ability.costs.bootSelf(),
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose an opposing A-value dude',
                choosingPlayer: 'current',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    participating: true,
                    condition: card => isDudeCard(card) && (card.value === 1)
                },
                cardType: ['dude'],
                gameAction: ['sendHome', 'boot']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.sendHome({ card: chosenTarget }), context);
                this.game.addMessage('{0} uses {1} to send {2} home booted', context.player, this, chosenTarget);
            }
        });
        this.action({
            title: 'Shootout: Discard a Sidekick',
            cost: ability.costs.bootSelf(),
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose a sidekick',
                choosingPlayer: 'current',
                cardCondition: {
                    location: 'play area',
                    participating: true,
                    condition: card => card.hasKeyword('sidekick')
                },
                cardType: ['goods'],
                gameAction: 'discard'
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveGameAction(GameActions.discardCard({ card: chosenTarget }), context);
                this.game.addMessage('{0} uses {1} to discard {2}', context.player, this, chosenTarget);
            }
        });
    }
}
export = OldWashoeClub;
