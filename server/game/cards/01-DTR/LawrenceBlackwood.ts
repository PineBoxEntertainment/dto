import { requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class LawrenceBlackwood extends DudeCard {
    static code = '01037';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Lawrence Blackwood',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            ifCondition: () => this.locationCard.owner !== this.controller && this.isAtDeed(),
            ifFailMessage: context => this.game.addMessage('{0} uses {1} but does not gain any CP because he is not at deed {0} does not own', context.player, this),
            message: context => this.game.addMessage('{0} uses {1} to gain CP unless he moves', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    until: {
                        onDudeMoved: event => Reflect.get(event, 'card') === this
                    },
                    match: this,
                    effect: [
                        ability.effects.modifyControl(1)
                    ]
                }));
            }
        });
    }
}
export = LawrenceBlackwood;
