import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class KyleWagner extends DudeCard {
    static code = '02005';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Kyle Wagner',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            ifCondition: () => this.locationCard && this.locationCard.hasKeyword('ranch'),
            ifFailMessage: context => this.game.addMessage('{0} uses {1}, but he fails as he is not at a Ranch', context.player, this),
            message: context => this.game.addMessage('{0} uses {1} to unboot {2} and its abilities may be used an additional time', context.player, this, this.locationCard),
            handler: context => {
                this.game.resolveGameAction(GameActions.unbootCard({ card: requireCard(this.locationCard) }), context);
                requireCard(this.locationCard).resetAbilities();
            }
        });
    }
}
export = KyleWagner;
