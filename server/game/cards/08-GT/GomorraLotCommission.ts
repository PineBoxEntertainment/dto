import { requireCard } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import { requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class GomorraLotCommission extends DeedCard {
    static code = '14014';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Gomorra Lot Commission',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.discardFromHand(card => card.getType() === 'deed')
            ],
            message: context => this.game.addMessage('{0} uses {1} and discards {2} to gain 1 GR', context.player, this, context.costs.discardFromHand),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                context.player.modifyGhostRock(1);
                const listedPlaces = this.game.filterCardsInPlay(card => card.getType() === 'deed' && card.title === requireCard(context.costs.discardFromHand).title);
                if (listedPlaces.length > 0) {
                    resolvedAbility.selectAnotherTarget(context.player, context, {
                        activePromptTitle: 'Select a dude to move',
                        waitingPromptTitle: 'Waiting for opponent to select dude',
                        cardCondition: card => isDudeCard(card) && (card.location === 'play area' && card.controller.equals(context.player)),
                        cardType: ['dude'],
                        gameAction: 'moveDude',
                        onSelect: (player, movingDude) => {
                            const selectedMovingDude = requireDude(movingDude);
                            const erstwhileLocation = selectedMovingDude.locationCard;
                            this.game.promptForLocation(context.player, {
                                activePromptTitle: 'Select destination for ' + selectedMovingDude.title,
                                waitingPromptTitle: 'Waiting for opponent to select location',
                                cardCondition: {
                                    location: 'play area',
                                    condition: card => listedPlaces.some(place => place === card)
                                },
                                cardType: 'deed',
                                onSelect: (player, mappedDeed) => {
                                    this.game.resolveGameAction(GameActions.moveDude({
                                        card: selectedMovingDude,
                                        targetUuid: requireCard(mappedDeed).gamelocation
                                    }), context).thenExecute(() => this.game.addMessage('{0} further uses {1} to send {2} from {3} to {4}', context.player, this, selectedMovingDude, erstwhileLocation, mappedDeed));
                                    return true;
                                },
                                source: this
                            });
                        },
                        source: this
                    });
                }
            }
        });
    }
}
export = GomorraLotCommission;
