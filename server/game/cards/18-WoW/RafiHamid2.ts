import { requireBoardCard } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import GameActions = require('../../GameActions/index.js');
import DudeCard = require('../../dudecard.js');
class RafiHamid2 extends DudeCard {
    static code = '26017';
    setupCardAbilities() {
        this.action({ title: 'Noon: Move to Government', playType: 'noon',
            target: { activePromptTitle: 'Choose a Government location', cardType: ['deed', 'outfit'], cardCondition: card => card.location === 'play area' && card.hasKeyword('Government') && card.uuid !== this.gamelocation },
            handler: context => this.game.resolveGameAction(GameActions.moveDude({ card: this, targetUuid: requireBoardCard(context.target).uuid }), context)
        });
        this.reaction({ title: 'React: Gain a permanent bullet',
            when: { onCardAced: event => isDudeCard(event.card) && event.fromPosse && this.isParticipating() &&
                (isDudeCard(event.cardStateWhenAced) ? event.cardStateWhenAced.controller : event.card.controller) !== this.controller },
            handler: () => this.modifyBullets(1)
        });
    }
}
export = RafiHamid2;
