import { isDudeCard } from '../../types/physicalCards.js';
import { requireBoardCard } from '../../types/cardScripts.js';
import { requireDude } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class DaomeiWang extends DudeCard {
    static code = '09004';
    setupCardAbilities() {
        this.reaction({
            title: 'Daomei Wang',
            when: {
                onCardEntersPlay: event => event.card === this
            },
            target: {
                activePromptTitle: 'Choose one of your Bandits to move',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => isDudeCard(card) && (card.belongsToGang('anarchists') && card !== this)
                },
                cardType: ['dude'],
                gameAction: 'moveDude'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.promptForLocation(context.player, {
                    activePromptTitle: 'Select destination',
                    waitingPromptTitle: 'Waiting for opponent to select location',
                    onSelect: (player, location) => {
                        const selectedLocation = requireBoardCard(location);
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: chosenTarget,
                            targetUuid: selectedLocation.uuid
                        }), context);
                        this.game.addMessage('{0} uses {1} to move {2} to {3}.', player, this, chosenTarget, selectedLocation);
                        return true;
                    }
                });
            }
        });
    }
}
export = DaomeiWang;
