import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class Roan extends GoodsCard {
    static code = '01088';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'React: Prevent booting',
            when: {
                onDudeJoiningPosse: event => event.card === this.parent &&
                    event.card.requirementsToJoinPosse().needToBoot
            },
            cost: ability.costs.bootSelf(),
            message: context => {
                const attachedDude = requireDude(this.parent);
                return this.game.addMessage('{0} uses {1} to prevent {2} from booting when joining posse', context.player, this, attachedDude);
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                const attachedDude = requireDude(this.parent);
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onShootoutPossesGathered: () => true,
                        onShootoutPhaseFinished: () => true
                    },
                    match: attachedDude,
                    effect: ability.effects.canJoinWithoutBooting()
                }));
            }
        });
    }
}
export = Roan;
