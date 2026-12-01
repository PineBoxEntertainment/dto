import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class TheOrientalSaloon extends DeedCard {
    static code = '19025';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            match: this,
            effect: ability.effects.determineControlByBullets()
        });
        this.reaction({
            title: 'Oriental Saloon',
            when: {
                onDrawHandsRevealed: () => this.controller.isCheatin()
            },
            cost: [ability.costs.bootSelf()],
            target: {
                activePromptTitle: 'Choose a dude to unboot',
                choosingPlayer: 'current',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => isDudeCard(card) && (card.booted &&
                        !card.locationCard.isOutOfTown())
                },
                cardType: ['dude'],
                gameAction: 'unboot'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to unboot {2} and give them 2 bounty', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.unbootCard({ card: chosenTarget }), context);
                this.game.resolveGameAction(GameActions.addBounty({ card: chosenTarget, amount: 2 }), context);
            }
        });
    }
}
export = TheOrientalSaloon;
