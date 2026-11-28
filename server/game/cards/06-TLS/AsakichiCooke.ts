import { isDudeCard } from '../../types/physicalCards.js';
import { requireBoardCard } from '../../types/cardScripts.js';
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class AsakichiCooke extends DudeCard {
    static code = '10004';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Move Your Dude',
            playType: 'noon',
            cost: ability.costs.discardFromHand(),
            target: {
                activePromptTitle: 'Choose your dude at this location',
                waitingPromptTitle: 'Waiting for opponent to choose a dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => isDudeCard(card) && (card.locationCard === this.locationCard && card !== this)
                },
                gameAction: 'moveDude',
                cardType: 'dude'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.promptForLocation(context.player, {
                    activePromptTitle: 'Select where to move your dude',
                    waitingPromptTitle: 'Waiting for opponent to select location',
                    onSelect: (player, location) => {
                        const selectedLocation = requireBoardCard(location);
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: chosenTarget,
                            targetUuid: selectedLocation.uuid
                        }), context);
                        this.game.addMessage('{0} uses {1} to discard a card from hand and move {2} to {3}', player, this, chosenTarget, selectedLocation);
                        return true;
                    }
                });
            }
        });
    }
}
export = AsakichiCooke;
