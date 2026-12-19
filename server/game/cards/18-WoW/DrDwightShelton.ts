import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import DudeCard = require('../../dudecard.js');
class DrDwightShelton extends DudeCard {
    static code = '26008';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Retrieve a Horse', playType: 'noon', cost: ability.costs.bootSelf(),
            ifCondition: () => this.locationCard.hasKeyword('Ranch'),
            target: { activePromptTitle: 'Choose a non-Gadget Horse', cardCondition: { location: 'discard pile', controller: 'current', condition: card => card.hasKeyword('Horse') && !card.isGadget() } },
            handler: context => this.game.resolveGameAction(GameActions.addToHand({ card: requireCard(context.target) }), context).thenExecute(() => {
                context.player.discardFromHand(1, () => true, { title: this.title, required: true }, context);
            })
        });
    }
}
export = DrDwightShelton;
