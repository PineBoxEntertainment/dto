import { requireBoardCard } from '../../types/cardScripts.js';
import GameActions = require('../../GameActions/index.js');
import DudeCard = require('../../dudecard.js');
class UncleHowardBearclaw extends DudeCard {
    static code = '26016';
    setupCardAbilities() {
        this.action({ title: 'Noon: Move Out of Town', playType: 'noon',
            target: { activePromptTitle: 'Choose an Out of Town location', cardType: ['deed', 'outfit'], cardCondition: card => card.location === 'play area' && card.hasKeyword('Out of Town') && card.uuid !== this.gamelocation },
            handler: context => this.game.resolveGameAction(GameActions.moveDude({ card: this, targetUuid: requireBoardCard(context.target).uuid }), context)
        });
    }
}
export = UncleHowardBearclaw;
