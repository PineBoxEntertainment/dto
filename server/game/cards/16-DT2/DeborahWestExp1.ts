import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class DeborahWestExp1 extends DudeCard {
    static code = '24075';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Deborah West (Exp.1)',
            playType: ['shootout'],
            cost: ability.costs.boot(card => card.location === 'play area' &&
                card.parent === this &&
                (card.hasKeyword('miracle') || (card.hasAllOfKeywords(['weapon', 'melee'])))),
            target: {
                activePromptTitle: 'Choose an opposing dude',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} and boots {2} to add one bounty to {3}', context.player, this, context.costs.boot, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.addBounty({ card: chosenTarget }), context);
            }
        });
    }
}
export = DeborahWestExp1;
