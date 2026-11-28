import DrawCard = require('../../drawcard.js');
import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class WaltersCreekDistillery extends DeedCard {
    static code = '14020';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Walters Creek Distillery',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select Saloon or Casino',
                choosingPlayer: 'current',
                cardCondition: { location: 'play area', controller: 'any', condition: card => (card.owner === this.controller || card.controller === this.controller) &&
                        card.hasOneOfKeywords(['Saloon', 'Casino']) &&
                        card instanceof DrawCard && this.isSameStreet(card)
                },
                cardType: ['deed', 'outfit'],
                gameAction: 'boot'
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context);
                if (chosenTarget.hasKeyword('Casino')) {
                    context.player.modifyGhostRock(2);
                    this.game.addMessage('{0} uses {1} and boots {2} to gain 2 GR', context.player, this, chosenTarget);
                }
                if (chosenTarget.hasKeyword('Saloon')) {
                    context.player.redrawFromHand(1, discardedCards => {
                        this.game.addMessage('{0} uses {1} and boots {2} to discard {3} to draw a card', context.player, this, chosenTarget, discardedCards[0]);
                    }, {
                        title: this.title
                    }, context);
                }
            }
        });
    }
}
export = WaltersCreekDistillery;
