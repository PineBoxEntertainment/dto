import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class DogsDuster extends GoodsCard {
    static code = '08013';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            condition: () => !!this.parent && this.parent.isWanted() === false,
            effect: ability.effects.modifyInfluence(1)
        });
        this.whileAttached({
            condition: () => !!this.parent && this.parent.hasKeyword('Deputy'),
            effect: ability.effects.doesNotGetBountyOnJoin(this)
        });
        this.action({
            title: 'Dog\'s Duster',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            condition: () => !!this.parent && !this.parent.booted,
            target: {
                activePromptTitle: 'Select dude to call out',
                cardCondition: { location: 'play area', wanted: true, controller: 'opponent' },
                cardType: 'dude',
                gameAction: 'callout'
            },
            message: context => this.game.addMessage('{0} uses {1}\'s {2} to call out {3}', context.player, this.parent, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.callOut({ caller: requireDude(this.parent), callee: chosenTarget }), context);
            }
        });
    }
}
export = DogsDuster;
