import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class SmithFamilyFarm extends DeedCard {
    static code = '25030';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'any',
            // Add always-on condition if effect is state dependent so it will be 
            // rechecked after every event
            condition: () => this.game.findCardsInLocation(this.uuid, card => isDudeCard(card) && !card.booted).length,
            match: this,
            effect: [
                ability.effects.modifyControl(1)
            ]
        });
        this.action({
            title: 'Get 2 GR and a card',
            playType: ['noon'],
            cost: ability.costs.boot(card => isDudeCard(card) &&
                card.controller.equals(this.controller) &&
                this.equals(card.locationCard)),
            message: context => this.game.addMessage('{0} uses {1} and boots {2} to get 2 GR and to draw a card', context.player, this),
            handler: context => {
                context.player.modifyGhostRock(2);
                context.player.drawCardsToHand(1, context);
            }
        });
    }
}
export = SmithFamilyFarm;
