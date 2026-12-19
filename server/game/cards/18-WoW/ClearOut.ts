import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class ClearOut extends SpellCard {
    static code = '26045';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({ title: 'Noon: Send an opposing dude home', playType: 'noon', cost: ability.costs.bootSelf(),
            target: { activePromptTitle: 'Choose an opposing dude here', cardType: 'dude', gameAction: 'sendHome', cardCondition: { location: 'play area', controller: 'opponent', condition: card => card.gamelocation === this.gamelocation } },
            difficulty: context => Number(requireDude(context.target).getGrit(context)),
            onSuccess: context => this.game.resolveGameAction(GameActions.sendHome({ card: requireDude(context.target), options: { needToBoot: Number(context.totalPullValue) >= Number(context.difficulty) + 6 } }), context)
        });
    }
}
export = ClearOut;
