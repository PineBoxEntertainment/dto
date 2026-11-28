import { requireCard, requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class VidaAzul extends DudeCard {
    static code = '20024';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Vida Azul',
            playType: ['noon'],
            cost: ability.costs.discardFromHand(),
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => isDudeCard(card) && (card.hasHorse() &&
                        card.isNearby(this.gamelocation))
                },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                let horses = chosenTarget.getAttachmentsByKeywords(['horse']);
                if (!horses.length) {
                    return;
                }
                this.game.resolveGameAction(GameActions.unbootCard({ card: horses[0] }), context);
                horses[0].resetAbilities();
                this.game.addMessage('{0} uses {1} and discards {2} to unboot {3} and its abilities may be use another time', context.player, this, context.costs.discardFromHand, horses[0]);
                if (requireCard(context.costs.discardFromHand).getType() === 'goods') {
                    this.game.resolveGameAction(GameActions.unbootCard({ card: chosenTarget }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to unboot {2}', context.player, this, chosenTarget);
                    });
                }
            }
        });
    }
}
export = VidaAzul;
