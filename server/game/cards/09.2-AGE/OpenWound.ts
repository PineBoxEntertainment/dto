import DrawCard = require('../../drawcard.js');
import { isDudeCard } from '../../types/physicalCards.js';
import { requireBoardCard } from '../../types/cardScripts.js';
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class OpenWound extends DeedCard {
    static code = '16012';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'any',
            condition: () => true,
            match: this,
            effect: [
                ability.effects.additionalDynamicAdjacency(card => card.location === 'play area' &&
                    card instanceof DrawCard && ['16012', '24140'].some(code => code === card.code) && card !== this, this.uuid)
            ]
        });
        this.action({
            title: '"Open Wound"',
            playType: 'noon',
            cost: ability.costs.payGhostRock(1),
            repeatable: true,
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => isDudeCard(card) && (card.gamelocation === this.gamelocation)
                },
                cardType: ['dude'],
                gameAction: 'moveDude'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.promptForLocation(context.player, {
                    activePromptTitle: 'Choose destination for ' + chosenTarget.title,
                    waitingPromptTitle: 'Waiting for opponent to choose destination',
                    cardCondition: { location: 'play area', condition: card => card.isAdjacent(this.uuid) },
                    onSelect: (player, location) => {
                        const selectedLocation = requireBoardCard(location);
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: chosenTarget,
                            targetUuid: selectedLocation.uuid
                        }), context);
                        this.game.addMessage('{0} uses {1} to move {2} to {3}', player, this, chosenTarget, selectedLocation);
                        return true;
                    }
                });
            },
        });
    }
}
export = OpenWound;
