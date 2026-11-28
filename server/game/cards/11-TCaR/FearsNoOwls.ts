import { requireBoardCard, requireDude } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class FearsNoOwls extends DudeCard {
    static code = '19007';
    setupCardAbilities() {
        this.action({
            title: 'Noon: Fears No Owls',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose your dude to move',
                cardCondition: { location: 'play area', controller: 'current' },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.promptForLocation(context.player, {
                    activePromptTitle: 'Select destination',
                    waitingPromptTitle: 'Waiting for opponent to select location',
                    cardCondition: {
                        location: 'play area',
                        condition: card => card.hasKeyword('holy ground') ||
                            (card.getType() === 'deed' && card.hasAttachmentWithKeywords(['totem']))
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
export = FearsNoOwls;
