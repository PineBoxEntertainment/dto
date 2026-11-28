import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class ProfEustaceTrue extends DudeCard {
    static code = '01026';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Prof. Eustace True',
            playType: ['noon'],
            cost: ability.costs.discardFromPlay(card => this.equals(card.parent) && card.isGadget()),
            actionContext: { card: this, gameAction: 'moveDude' },
            handler: context => {
                this.game.promptForLocation(context.player, {
                    activePromptTitle: 'Select where Eustace should move to',
                    waitingPromptTitle: 'Waiting for opponent to select location for Eustace',
                    cardCondition: { location: 'play area' },
                    onSelect: (player, location) => {
                        const selectedLocation = requireCard(location);
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: this,
                            targetUuid: selectedLocation.uuid
                        }), context);
                        this.game.addMessage('{0} uses {1}, discarding his {2} to move him to {3}', player, this, context.costs.discardFromPlay, selectedLocation);
                        return true;
                    }
                });
            }
        });
    }
}
export = ProfEustaceTrue;
