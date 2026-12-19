import { requireCard, requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class KimLloyd extends DudeCard {
    static code = '25021';
    setupCardAbilities() {
        this.action({
            title: 'Kim Lloyd',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose a wanted dude to move',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    wanted: true,
                    condition: card => isDudeCard(card) && (card.gamelocation === this.gamelocation)
                },
                cardType: ['dude'],
                gameAction: 'moveDude'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.promptForLocation(context.player, {
                    activePromptTitle: 'Select target location',
                    waitingPromptTitle: 'Waiting for opponent to select target location',
                    cardCondition: {
                        location: 'play area',
                        condition: card => card.isAdjacent(this.gamelocation) && card.getType() === 'deed'
                    },
                    cardType: 'deed',
                    onSelect: (player, location) => {
                        const selectedLocation = requireCard(location);
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: chosenTarget,
                            targetUuid: selectedLocation.uuid
                        }), context).thenExecute(() => {
                            this.applyAbilityEffect(resolvedAbility, ability => ({
                                match: this,
                                effect: [
                                    ability.effects.setAsStud()
                                ]
                            }));
                            this.game.addMessage('{0} uses {1} to move {2} to {3} and make {1} a stud', player, this, chosenTarget, selectedLocation);
                        });
                        return true;
                    },
                    source: this
                });
            }
        });
    }
}
export = KimLloyd;
