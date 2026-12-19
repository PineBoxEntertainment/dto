import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import DudeCard = require('../../dudecard.js');
class NatWright extends DudeCard {
    static code = '26019';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({ title: 'Noon: Call out a wanted dude', playType: 'noon',
            cost: ability.costs.boot(card => card.parent === this && card.hasKeyword('Melee') && card.hasKeyword('Weapon')),
            target: { activePromptTitle: 'Choose a wanted dude here', cardType: 'dude', gameAction: 'callout', cardCondition: { location: 'play area', controller: 'opponent', wanted: true, condition: card => card.gamelocation === this.gamelocation } },
            handler: context => this.game.resolveGameAction(GameActions.callOut({ caller: this, callee: requireDude(context.target) }), context)
        });
    }
}
export = NatWright;
