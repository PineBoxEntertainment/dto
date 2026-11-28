import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class ForsakenHound extends GoodsCard {
    static code = '19031';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Resolution: Forsaken Hound',
            playType: ['resolution'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose dude',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to prevent both {2} and {3} from fleeing this round', context.player, this, this.parent, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.untilEndOfShootoutRound(resolvedAbility, ability => ({
                    match: requireDude(this.parent),
                    effect: ability.effects.cannotFlee()
                }));
                this.untilEndOfShootoutRound(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.cannotFlee()
                }));
            }
        });
    }
}
export = ForsakenHound;
