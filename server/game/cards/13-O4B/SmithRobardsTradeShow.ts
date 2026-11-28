import { requireCard, requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import OutfitCard = require('../../outfitcard.js');
class SmithRobardsTradeShow extends OutfitCard {
    static code = '21005';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Smith & Robards Trade Show',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.boot(card => card.controller === this.owner &&
                    card.location === 'play area' &&
                    card.getType() === 'goods' &&
                    card.isGadget())
            ],
            handler: context => {
                const resolvedAbility = requireAbility(context);
                context.player.redrawFromHand(1, () => {
                    this.game.addMessage('{0} uses {1} and boots {2} to discard a card and draw a card', context.player, this, requireCard(context.costs.boot));
                }, {
                    title: this.title
                });
                const gadgetLocationCard = requireCard(context.costs.boot).locationCard;
                if (gadgetLocationCard && gadgetLocationCard.controller === this.owner &&
                    gadgetLocationCard.owner !== this.owner) {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: requireCard(context.costs.boot),
                        effect: ability.effects.modifyControl(1)
                    }));
                    this.game.addMessage('{0} uses {1} to give {2} 1 CP until the end of the turn', context.player, this, requireCard(context.costs.boot));
                }
            }
        });
    }
}
export = SmithRobardsTradeShow;
