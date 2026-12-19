import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import DeedCard = require('../../deedcard.js');
class ScoutsRestRanch extends DeedCard {
    static code = '26033';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({ title: 'Noon: Move your rider home', playType: 'noon', cost: ability.costs.bootSelf(),
            target: { activePromptTitle: 'Choose your dude with a Horse', cardType: 'dude', gameAction: 'moveDude', cardCondition: { location: 'play area', controller: 'current', condition: card => isDudeCard(card) && card.attachments.some(attachment => attachment.hasKeyword('Horse')) && !card.isAtHome() } },
            handler: context => {
                const dude = requireDude(context.target); this.game.resolveGameAction(GameActions.moveDude({ card: dude, targetUuid: dude.controller.requireOutfit().uuid }), context);
            }
        });
    }
}
export = ScoutsRestRanch;
