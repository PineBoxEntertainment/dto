import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class LuFeng extends DudeCard {
    static code = '25003';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Boot Dude or Deed',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select Deed or Dude to boot',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => !card.equals(this) && card.isInSameLocation(this)
                },
                cardType: ['deed', 'dude'],
                gameAction: 'boot'
            },
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} uses {1} to boot {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context);
            }
        });
    }
}
export = LuFeng;
