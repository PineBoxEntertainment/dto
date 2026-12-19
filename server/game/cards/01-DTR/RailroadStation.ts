import { isDudeCard } from '../../types/physicalCards.js';
import { requireBoardCard } from '../../types/cardScripts.js';
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class RailroadStation extends DeedCard {
    static code = '01079';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Railroad Station',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select dude to move from this location',
                cardCondition: { location: 'play area', controller: 'current', condition: card => isDudeCard(card) && (card.locationCard === this) },
                cardType: ['dude'],
                gameAction: 'moveDude'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.promptForLocation(context.player, {
                    activePromptTitle: 'Select destination for ' + chosenTarget.title,
                    waitingPromptTitle: 'Waiting for opponent to select location',
                    cardCondition: {
                        location: 'play area',
                        condition: card => !card.equals(this)
                    },
                    onSelect: (player, location) => {
                        const selectedLocation = requireBoardCard(location);
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: chosenTarget,
                            targetUuid: selectedLocation.uuid
                        }), context);
                        this.game.addMessage('{0} uses {1} to move {2} to {3}', player, this, chosenTarget, selectedLocation);
                        return true;
                    },
                    source: this
                });
            }
        });
    }
}
export = RailroadStation;
