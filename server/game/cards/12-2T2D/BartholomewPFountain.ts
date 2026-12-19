import { requireBoardCard, requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class BartholomewPFountain extends DudeCard {
    static code = '20025';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Bartholomew P. Fountain',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.boot(card => card.location === 'play area' &&
                    card.owner === this.controller &&
                    card.hasKeyword('ranch'))
            ],
            target: {
                activePromptTitle: 'Choose a dude to move',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => isDudeCard(card) && (card.isNearby(this.gamelocation))
                },
                cardType: ['dude'],
                gameAction: 'moveDude'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.promptForLocation(context.player, {
                    activePromptTitle: `Select where ${chosenTarget.title} should move to`,
                    cardCondition: {
                        location: 'play area',
                        condition: card => card.controller === context.player ||
                            card.owner === context.player
                    },
                    onSelect: (player, location) => {
                        const selectedLocation = requireBoardCard(location);
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: chosenTarget,
                            targetUuid: selectedLocation.uuid
                        }), context);
                        this.game.addMessage('{0} uses {1} and boots {2} to move {3} to {4}', player, this, context.costs.boot, chosenTarget, selectedLocation);
                        return true;
                    },
                    onCancel: player => this.game.addMessage('{0} uses {1} and boots {2}, but does not select where to move {3}', player, this, context.costs.boot, chosenTarget),
                    source: this
                });
            }
        });
    }
}
export = BartholomewPFountain;
