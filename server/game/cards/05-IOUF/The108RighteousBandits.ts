import { requireBoardCard } from '../../types/cardScripts.js';
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import OutfitCard = require('../../outfitcard.js');
class The108RighteousBandits extends OutfitCard {
    static code = '09001';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: The 108 Righteous Bandits',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose your dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'current'
                },
                cardType: ['dude'],
                gameAction: 'moveDude'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.promptForLocation(context.player, {
                    activePromptTitle: 'Select where to move your dude',
                    waitingPromptTitle: 'Waiting for opponent to select location',
                    cardCondition: card => card.location === 'play area' &&
                        card.uuid !== chosenTarget.gamelocation &&
                        this.game.getDudesAtLocation(card.uuid).some(dude => dude.controller === this.owner),
                    onSelect: (player, location) => {
                        const selectedLocation = requireBoardCard(location);
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: chosenTarget,
                            targetUuid: selectedLocation.uuid
                        }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to move {2} to {3}', player, this, chosenTarget, selectedLocation);
                        });
                        return true;
                    },
                    source: this
                });
            }
        });
    }
}
export = The108RighteousBandits;
