import { requireBoardCard } from '../../types/cardScripts.js';
import { requireDude } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class BackWays extends ActionCard {
    static code = '02019';
    setupCardAbilities() {
        this.action({
            title: 'Back Ways',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Select your wanted dude to move',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    wanted: true
                },
                cardType: ['dude'],
                gameAction: 'moveDude'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const erstwhileLocation = chosenTarget.locationCard;
                this.game.promptForLocation(context.player, {
                    activePromptTitle: 'Choose destination for ' + chosenTarget.title,
                    cardCondition: {
                        location: 'play area',
                        condition: card => !card.equals({ uuid: Reflect.get(erstwhileLocation, 'uuid') })
                    },
                    onSelect: (player, location) => {
                        const selectedLocation = requireBoardCard(location);
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: chosenTarget,
                            targetUuid: selectedLocation.uuid
                        }), context);
                        this.game.addMessage('{0} uses {1} to move {2} from {3} to {4}', player, this, chosenTarget, erstwhileLocation, selectedLocation);
                        return true;
                    },
                    source: this
                });
            }
        });
    }
}
export = BackWays;
