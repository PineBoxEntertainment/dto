import { findOpponent, requireOpponent, requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions');
import OutfitCard = require('../../outfitcard');
class GraciousGifts2 extends OutfitCard {
    static code = '24001';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => Boolean(findOpponent(this.owner) && this.owner.ghostrock <= requireOpponent(this.owner).ghostrock),
            match: this.owner,
            effect: ability.effects.modifyNightfallDiscard(1)
        });
        this.action({
            title: 'Noon: Unboot Your Dude',
            playType: 'noon',
            cost: [
                ability.costs.bootSelf(),
                ability.costs.payGhostRock(2)
            ],
            target: {
                activePromptTitle: 'Select Your Dude to unboot',
                waitingPromptTitle: 'Waiting for Opponent to Select Their Dude',
                cardCondition: card => isDudeCard(card) && (card.location === 'play area' && card.controller.equals(this.controller) && card.booted),
                cardType: 'dude',
                gameAction: 'unboot'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to unboot {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.unbootCard({ card: chosenTarget }), context);
            }
        });
    }
}
export = GraciousGifts2;
