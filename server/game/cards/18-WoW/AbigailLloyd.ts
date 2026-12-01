import { requireCard } from '../../types/cardScripts.js';
import GameActions = require('../../GameActions/index.js');
import DudeCard = require('../../dudecard.js');
class AbigailLloyd extends DudeCard {
    static code = '26022';
    setupCardAbilities() {
        this.action({ title: 'Resolution: Discard an opposing attachment', playType: 'resolution', condition: () => this.controller.isCheatin(),
            target: { activePromptTitle: 'Choose opposing goods or spell', cardType: ['goods', 'spell'], gameAction: 'discard', cardCondition: { location: 'play area', controller: 'opponent', participating: true } },
            handler: context => this.game.resolveGameAction(GameActions.discardCard({ card: requireCard(context.target) }), context)
        });
    }
}
export = AbigailLloyd;
