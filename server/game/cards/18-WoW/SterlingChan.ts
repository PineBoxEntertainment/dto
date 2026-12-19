import { requireAbility, requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class SterlingChan extends DudeCard {
    static code = '26006';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Prevent Nightfall unbooting', playType: 'noon', cost: ability.costs.bootSelf(),
            target: { activePromptTitle: 'Choose a dude here', cardType: 'dude', cardCondition: { location: 'play area', condition: card => card.gamelocation === this.gamelocation } },
            handler: context => {
                const target = requireDude(context.target);
                this.game.once('onNightfallUnbooting', () => {
                    if(this.location === 'play area' && target.location === 'play area' && target.gamelocation === this.gamelocation) {
                        this.untilEndOfRound(requireAbility(context), ability => ({ match: target, effect: ability.effects.doesNotUnbootAtNightfall() }));
                    }
                });
            }
        });
    }
}
export = SterlingChan;
