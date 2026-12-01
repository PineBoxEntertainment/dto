import { requireCard } from '../../types/cardScripts.js';
import GameActions = require('../../GameActions/index.js');
import DudeCard = require('../../dudecard.js');
class JettCanCega extends DudeCard {
    static code = '26013';
    setupCardAbilities() {
        this.reaction({
            title: 'React: Boot an opposing card', triggerBefore: true, repeatable: true, location: ['play area', 'discard pile', 'dead pile', 'hand', 'draw deck', 'draw hand', 'out of game'],
            when: { onDudeLeftPosse: event => event.card === this },
            target: { activePromptTitle: 'Choose an opposing card', gameAction: 'boot',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true } },
            handler: context => this.game.resolveGameAction(GameActions.bootCard({ card: requireCard(context.target) }), context)
        });
    }
}
export = JettCanCega;
