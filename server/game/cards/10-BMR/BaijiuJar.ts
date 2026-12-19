import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
import DrawCard = require('../../drawcard.js');

class BaijiuJar extends GoodsCard {
    static code = '18026';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            condition: () => this.parent instanceof DrawCard && this.parent.locationCard.hasKeyword('Saloon'),
            effect: [
                ability.effects.modifyValue(3),
                ability.effects.modifyInfluence(1)
            ]
        });
        this.action({
            title: 'Baijiu Jar',
            playType: ['shootout'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.discardMultipleFromHand(3)
            ],
            handler: context => {
                context.player.drawCardsToHand(4, context);
                this.game.addMessage('{0} uses {1} to discard three cards to draw four cards', context.player, this);
            }
        });
    }
}

export = BaijiuJar;
