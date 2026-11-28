import { incomingPlayType, requireDude, requireAbility } from '../../types/cardScripts.js';
import GameActions = require('../../GameActions');
import GoodsCard = require('../../goodscard.js');
class MagnumRounds extends GoodsCard {
    static code = '22039';
    setupCardAbilities() {
        this.action({
            title: 'Shootout: Magnum Rounds',
            playType: ['shootout'],
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireDude(this.parent),
                    effect: ability.effects.modifyBullets(1)
                }));
                if (!context.player.isCheatin()) {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: this.game.getPlayers(),
                        effect: [
                            ability.effects.cannotModifyHandRanks(this, context => ['shootout', 'resolution', 'react'].some(type => type === incomingPlayType(context))),
                            ability.effects.cannotIncreaseCasualties(this, context => ['shootout', 'resolution', 'react'].some(type => type === incomingPlayType(context))),
                            ability.effects.cannotDecreaseCasualties(this, context => ['shootout', 'resolution', 'react'].some(type => type === incomingPlayType(context)))
                        ]
                    }));
                    this.game.addMessage('{0} uses {1} to give {2} +1 bullets, hand ranks and casualties cannot be modified ' +
                        'this shootout by other than Traits and Cheatin\' Resolutions', context.player, this, this.parent);
                }
                else {
                    this.game.addMessage('{0} uses {1} to give {2} +1 bullets', context.player, this, this.parent);
                }
                this.game.resolveGameAction(GameActions.discardCard({ card: this }), context);
            }
        });
    }
}
export = MagnumRounds;
