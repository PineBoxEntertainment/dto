import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class QuarterHorse extends GoodsCard {
    static code = '20037';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'Quarter Horse',
            triggerBefore: true,
            when: {
                onDudesReturnAfterJob: event => event.job.jobSuccessful &&
                    this.parent?.controller === event.job.leaderPlayer &&
                    event.job.mark !== requireDude(this.parent).controller.getOutfitCard()
            },
            cost: ability.costs.bootSelf(),
            message: context => this.game.addMessage('{0} uses {1} to prevent {2} from going home booted after job', context.player, this, this.parent),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onShootoutPhaseFinished: () => true
                    },
                    match: requireDude(this.parent),
                    effect: ability.effects.doesNotReturnAfterJob()
                }));
            }
        });
    }
}
export = QuarterHorse;
