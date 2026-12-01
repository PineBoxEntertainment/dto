import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class MountainLionFriend extends GoodsCard {
    static code = '14025';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.isParticipating(),
            match: this.controller,
            effect: ability.effects.modifyPosseDrawBonus(1)
        });
        this.reaction({
            title: 'React: Mountain Lion Friend',
            when: {
                onShootoutCasualtiesStepStarted: () => this.isParticipating()
            },
            cost: ability.costs.aceSelf(),
            handler: context => {
                this.game.resolveGameAction(GameActions.decreaseCasualties({
                    player: context.player,
                    amount: 2
                }), context).thenExecute(() => {
                    this.game.addMessage('{0} aces {1} to reduce casualties by 2', context.player, this);
                });
            }
        });
    }
}
export = MountainLionFriend;
