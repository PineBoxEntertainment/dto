import { requireBoardCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class MicahRyse extends DudeCard {
    static code = '01005';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Micah Ryse',
            playType: ['noon'],
            cost: ability.costs.boot({
                type: 'spell',
                condition: card => card.isHex() && card.parent === this
            }),
            actionContext: { card: this, gameAction: 'moveDude' },
            handler: context => {
                this.game.promptForLocation(context.player, {
                    activePromptTitle: 'Select where Mycah should move to',
                    waitingPromptTitle: 'Waiting for opponent to select location for Mycah',
                    cardCondition: { location: 'play area' },
                    onSelect: (player, location) => {
                        const selectedLocation = requireBoardCard(location);
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: this,
                            targetUuid: selectedLocation.uuid
                        }), context);
                        this.game.addMessage('{0} uses {1} to move him to {2}', player, this, selectedLocation);
                        return true;
                    }
                });
            }
        });
    }
}
export = MicahRyse;
