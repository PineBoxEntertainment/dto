import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class Marty extends GoodsCard {
    static code = '12016';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.attachmentRestriction({ keyword: 'mad scientist' });
        this.whileAttached({
            condition: () => true,
            effect: ability.effects.modifySkillRating('mad scientist', 1)
        });
        this.reaction({
            title: 'React: Marty',
            when: {
                onGadgetInventing: event => event.scientist === this.parent && event.bootedToInvent
            },
            cost: ability.costs.bootSelf(),
            message: context => this.game.addMessage('{0} uses {1} to unboot {2}', context.player, this, this.parent),
            handler: context => {
                this.game.resolveGameAction(GameActions.unbootCard({ card: requireDude(this.parent) }), context);
            }
        });
    }
}
export = Marty;
