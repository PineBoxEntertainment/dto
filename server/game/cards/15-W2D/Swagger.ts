import { requireBoardCard, requireDude, requireAbility } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import PhaseNames = require('../../Constants/PhaseNames.js');
import GameActions = require('../../GameActions/index.js');
class Swagger extends ActionCard {
    static code = '23055';
    setupCardAbilities() {
        this.action({
            title: 'Noon: Swagger',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose your dude to move',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    booted: false
                },
                cardType: ['dude'],
                gameAction: 'moveDude'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.promptForLocation(context.player, {
                    activePromptTitle: `Select where ${chosenTarget.title} should move to`,
                    cardCondition: {
                        location: 'play area',
                        condition: card => card.isAdjacent(chosenTarget.gamelocation)
                    },
                    onSelect: (player, location) => {
                        const selectedLocation = requireBoardCard(location);
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: chosenTarget,
                            targetUuid: selectedLocation.uuid
                        }), context);
                        this.untilEndOfPhase(resolvedAbility, ability => ({
                            match: chosenTarget,
                            effect: ability.effects.modifyDeedInfluence(1)
                        }), PhaseNames.Upkeep);
                        this.game.addMessage('{0} uses {1} to move {2} to {3} and gives them +1 influence for controlling deeds until end of Upkeep', player, this, chosenTarget, selectedLocation);
                        return true;
                    },
                    source: this
                });
            }
        });
    }
}
export = Swagger;
