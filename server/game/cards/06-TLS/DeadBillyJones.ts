import { isDudeCard } from '../../types/physicalCards.js';
import { requireBoardCard } from '../../types/cardScripts.js';
import { requireDude } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class DeadBillyJones extends DudeCard {
    static code = '10014';
    setupCardAbilities() {
        this.action({
            title: 'Noon: "Dead" Billy Jones',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose your dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => isDudeCard(card) && (card.hasHorse() &&
                        card.isNearby(this.gamelocation))
                },
                cardType: ['dude'],
                gameAction: 'moveDude',
                ifAble: true
            },
            ifCondition: () => this.controller.cardsInPlay.some(card => card.hasKeyword('ranch')),
            ifFailMessage: context => this.game.addMessage('{0} uses {1} but it fails as they do not control a Ranch', context.player, this),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                if (!chosenTarget) {
                    this.game.addMessage('{0} uses {1} but there is no dude with a horse', context.player, this);
                    return;
                }
                this.game.promptForLocation(context.player, {
                    activePromptTitle: `Select where to move ${chosenTarget.title}`,
                    waitingPromptTitle: 'Waiting for opponent to select location',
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
export = DeadBillyJones;
