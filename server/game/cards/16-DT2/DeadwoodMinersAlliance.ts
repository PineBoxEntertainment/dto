import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import OutfitCard = require('../../outfitcard.js');
class DeadwoodMinersAlliance extends OutfitCard {
    static code = '24011';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => true,
            match: card => isDudeCard(card) &&
                card.isInTownSquare() &&
                card.bounty >= 4,
            effect: ability.effects.modifyControl(1)
        });
        this.action({
            title: 'Noon: Deadwood Miner\'s Alliance',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.boot(card => card.location === 'play area' &&
                    card.controller === this.controller &&
                    isDudeCard(card) &&
                    card.locationCard && card.locationCard.owner !== this.owner)
            ],
            handler: context => {
                let bountyAmount = 1;
                let amountGR = 1;
                const targetLocation = requireDude(context.costs.boot).locationCard;
                if (targetLocation && targetLocation.isPublic()) {
                    bountyAmount += 1;
                }
                if (targetLocation && targetLocation.isPrivate()) {
                    amountGR += 1;
                }
                this.game.resolveGameAction(GameActions.addBounty({
                    card: requireDude(context.costs.boot),
                    amount: bountyAmount
                }), context);
                context.player.modifyGhostRock(amountGR);
                this.game.addMessage('{0} uses {1} to boot {2} and give them {3} bounty and to gain {4} GR', context.player, this, context.costs.boot, bountyAmount, amountGR);
            }
        });
    }
}
export = DeadwoodMinersAlliance;
