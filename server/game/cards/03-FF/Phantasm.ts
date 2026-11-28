import { isDudeCard } from '../../types/physicalCards.js';
import { requireBoardCard } from '../../types/cardScripts.js';
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class Phantasm extends SpellCard {
    static code = '05032';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Noon: Phantasm: Move Unbooted Dude',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select unbooted dude to move',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: card => isDudeCard(card) && ((card.gamelocation === this.gamelocation ||
                        card.isAdjacent(this.gamelocation)) &&
                        !card.booted)
                },
                cardType: ['dude'],
                gameAction: 'moveDude'
            },
            difficulty: 9,
            onSuccess: context => {
                const chosenTarget = requireDude(context.target);
                this.game.promptForLocation(this.controller, {
                    promptTitle: this.title,
                    activePromptTitle: 'Select where the dude should move to',
                    waitingPromptTitle: 'Waiting for opponent to select location',
                    cardCondition: {
                        location: 'play area',
                        condition: card => card.isAdjacent(chosenTarget.gamelocation)
                    },
                    cardType: ['location', 'townsquare'],
                    onSelect: (player, location) => {
                        const selectedLocation = requireBoardCard(location);
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: chosenTarget,
                            targetUuid: selectedLocation.uuid
                        }), context);
                        this.game.addMessage('{0} uses {1} to move {2} to {3}', context.player, this, chosenTarget, selectedLocation);
                        return true;
                    }
                });
            },
        });
        this.spellAction({
            title: 'Noon: Phantasm: Move Booted Dude',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select booted dude to move',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: card => isDudeCard(card) && (!!this.parent && card.gamelocation === this.parent.gamelocation &&
                        card.booted)
                },
                cardType: ['dude'],
                gameAction: 'moveDude'
            },
            difficulty: 12,
            onSuccess: context => {
                const chosenTarget = requireDude(context.target);
                this.game.promptForLocation(this.controller, {
                    promptTitle: this.title,
                    activePromptTitle: 'Select where the dude should move to',
                    waitingPromptTitle: 'Waiting for opponent to select location',
                    cardCondition: {
                        location: 'play area',
                        condition: card => card.isAdjacent(chosenTarget.gamelocation)
                    },
                    cardType: ['location', 'townsquare'],
                    onSelect: (player, location) => {
                        const selectedLocation = requireBoardCard(location);
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: chosenTarget,
                            targetUuid: selectedLocation.uuid
                        }), context);
                        this.game.addMessage('{0} uses {1} to move {2} to {3}', context.player, this, chosenTarget, selectedLocation);
                        return true;
                    }
                });
            },
        });
    }
}
export = Phantasm;
