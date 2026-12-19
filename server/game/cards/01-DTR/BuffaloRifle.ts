import { requireAbility, requireDude } from '../../types/cardScripts.js';
import GoodsCard = require('../../goodscard.js');
class BuffaloRifle extends GoodsCard {
    static code = '01097';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onDudeJoiningPosse: event => event.card === this.parent && this.game.getShootoutGameLocation().isAdjacent(this.gamelocation)
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                const attachedDude = requireDude(this.parent);
                context.game.promptForYesNo(context.player, {
                    title: 'Do you want to use ' + this.title + ' and snipe from distance?',
                    onYes: () => {
                        this.lastingEffect(resolvedAbility, ability => ({
                            until: {
                                onShootoutPossesGathered: () => true,
                                onShootoutPhaseFinished: () => true
                            },
                            match: attachedDude,
                            effect: [
                                ability.effects.canJoinWithoutMoving(),
                                ability.effects.canJoinWithoutBooting()
                            ]
                        }));
                        this.game.addMessage('{0} uses {1} to join {2} to posse from adjacent location', context.player, this, attachedDude);
                    }
                });
            }
        });
    }
}
export = BuffaloRifle;
