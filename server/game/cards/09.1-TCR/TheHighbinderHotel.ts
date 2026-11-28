import { requireDude, requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class TheHighbinderHotel extends DeedCard {
    static code = '15008';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: The Highbinder Hotel',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose dude to send home',
                cardCondition: { location: 'play area', controller: 'current', participating: true },
                cardType: 'dude',
                gameAction: ['sendHome', 'boot']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to send {2} home booted', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                requireShootout(this.game).sendHome(chosenTarget, context);
            }
        });
    }
}
export = TheHighbinderHotel;
