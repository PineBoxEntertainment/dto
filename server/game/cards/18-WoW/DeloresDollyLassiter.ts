import { requireAbility, requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import DudeCard = require('../../dudecard.js');
class DeloresDollyLassiter extends DudeCard {
    static code = '26007';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Refresh this deed', playType: 'noon', cost: ability.costs.payGhostRock(1), condition: () => this.isAtDeed(),
            handler: context => {
                const deed = requireCard(this.locationCard);
                this.game.resolveGameAction(GameActions.unbootCard({ card: deed }), context);
                const usages = [...deed.abilities.actions, ...deed.abilities.reactions].map(action => action.usage).filter(usage => usage.limit > 0);
                this.untilEndOfRound(requireAbility(context), () => ({ match: deed, effect: {
                    apply: () => {
                        usages.forEach(usage => usage.limit++);
                    },
                    unapply: () => {
                        usages.forEach(usage => usage.limit--);
                    }
                } }));
            }
        });
    }
}
export = DeloresDollyLassiter;
