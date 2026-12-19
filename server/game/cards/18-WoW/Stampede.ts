import { requireAbility, requireContext } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import ActionCard = require('../../actioncard.js');
class Stampede extends ActionCard {
    static code = '26058';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.job({ title: 'Noon Job: STAMPEDE!', playType: 'noon', cost: ability.costs.bootLeader(),
            target: { cardType: 'townsquare', cardCondition: card => card.uuid === 'townsquare' },
            onSuccess: (_job, optionalContext) => {
                const context = requireContext(optionalContext);
                const boots = this.game.townsquare.getDudes().map(card => GameActions.bootCard({ card }));
                this.game.resolveGameAction(GameActions.simultaneously(boots), context);
                this.untilEndOfRound<import('../../locationcard.js')>(requireAbility(context), ability => ({ targetController: 'any', match: card => card.isLocationCard() && card.uuid !== 'townsquare' && !card.hasKeyword('Out of Town'),
                    effect: ability.effects.preventAdjacency(this.game.townsquare, this) }));
            }
        });
    }
}
export = Stampede;
