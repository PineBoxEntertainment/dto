import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class SilverWeavedStaff extends GoodsCard {
    static code = '24180';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Silver-Weaved Staff',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a spell to boot',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['spell'],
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
export = SilverWeavedStaff;
