import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');

class NatWright extends DudeCard {
    static code = '26019';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Nat Wright',
            playType: 'noon',
            cost: ability.costs.boot(card => card.hasKeyword('melee') && card.parent === this),
            target: {
                activePromptTitle: 'Select an opposing wanted dude to call out.',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: card => card instanceof DudeCard && card.bounty > 0 && card.gamelocation === this.gamelocation },
                cardType: 'dude'
            },
            message: context =>
                this.game.addMessage('{0} uses {1}\'s ability to call out {2}', context.player, this, context.target),
            handler: context => {
                this.game.resolveGameAction(GameActions.callOut({
                    caller: this,
                    callee: requireDude(context.target)
                }), context);
            }
        });
    }
}

export = NatWright;
