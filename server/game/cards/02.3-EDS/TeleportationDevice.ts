import { requireDude, requireBoardCard } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import { requirePull } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
import GameActions = require('../../GameActions/index.js');
class TeleportationDevice extends GoodsCard {
    static code = '04015';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.attachmentRestriction(card => card.controller === this.controller &&
            card.getType() === 'deed');
        this.action({
            title: 'Noon: Teleportation Device',
            playType: ['noon'],
            repeatable: true,
            cost: [
                ability.costs.payGhostRock(1),
                ability.costs.pull()
            ],
            targets: {
                tDude: {
                    activePromptTitle: 'Select your dude to teleport',
                    cardCondition: {
                        location: 'play area',
                        controller: 'current',
                        condition: card => isDudeCard(card) && (card.locationCard === this.locationCard)
                    },
                    cardType: ['dude']
                },
                tDest: {
                    activePromptTitle: 'Choose teleportation destination',
                    cardCondition: {
                        location: 'play area',
                        condition: card => card.gamelocation !== this.gamelocation
                    },
                    cardType: ['location', 'townsquare']
                }
            },
            handler: context => {
                const resolvedPull = requirePull(context);
                let teleMessage = '{0} uses {1} on {2}';
                if (resolvedPull.pulledSuit.toLowerCase() === 'clubs') {
                    this.game.resolveGameAction(GameActions.discardCard({ card: requireDude(context.targets.getTarget('tDude')) }), context).thenExecute(() => {
                        teleMessage += ', no one knows where they ended up';
                    });
                }
                else {
                    this.game.resolveGameAction(GameActions.moveDude({
                        card: requireDude(context.targets.getTarget('tDude')),
                        targetUuid: requireBoardCard(context.targets.getTarget('tDest')).uuid
                    }), context).thenExecute(() => {
                        teleMessage += ', moving them to {3}';
                    });
                }
                this.game.queueSimpleStep(() => {
                    this.game.addMessage(teleMessage, context.player, this, requireDude(context.targets.getTarget('tDude')), requireBoardCard(context.targets.getTarget('tDest')));
                });
            }
        });
    }
}
export = TeleportationDevice;
