import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
class BuriedTreasure extends ActionCard {
    static code = '08020';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Buried Treasure',
            playType: ['noon'],
            cost: ability.costs.ace(card => card.location === 'discard pile' &&
                card.controller === this.controller),
            message: context => this.game.addMessage('{0} uses {1} and aces {2} to gain 3 GR and draw a card', context.player, this, context.costs.ace),
            handler: context => {
                context.player.modifyGhostRock(3);
                context.player.drawCardsToHand(1, context);
            }
        });
    }
}
export = BuriedTreasure;
