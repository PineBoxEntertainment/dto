import { requireDude } from '../../types/cardScripts.js';
import { requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class PersonalOrnithopter extends GoodsCard {
    static code = '11019';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Repeat Shootout: Join Posse',
            playType: 'shootout:join',
            cost: ability.costs.payGhostRock(1),
            condition: () => this.game.shootout && !!this.parent && !this.parent.isParticipating(),
            actionContext: { card: this.parent, gameAction: 'joinPosse' },
            repeatable: true,
            message: context => this.game.addMessage('{0} uses {1} to have {2} soar into their posse', context.player, this, this.parent),
            handler: context => {
                this.game.resolveGameAction(GameActions.joinPosse({ card: requireDude(this.parent) }), context);
            }
        });
        this.action({
            title: 'Shootout: Flee',
            playType: 'shootout',
            cost: ability.costs.bootSelf(),
            actionContext: { card: this.parent, gameAction: ['sendHome', 'boot'] },
            message: context => this.game.addMessage('{0} uses {1} to send {2} home booted', context.player, this, this.parent),
            handler: context => {
                requireShootout(this.game).sendHome(requireDude(this.parent), context);
            }
        });
    }
}
export = PersonalOrnithopter;
