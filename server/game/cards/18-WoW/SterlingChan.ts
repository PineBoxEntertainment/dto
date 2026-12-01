import { requireAbility, requireBoardCard, requireCard, requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');

class SterlingChan extends DudeCard {
    static code = '26006';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Sterling Chan',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose your dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: card => card.gamelocation === this.gamelocation
                },
                cardType: ['dude']
            },
            message: context =>
                this.game.addMessage('{0} uses {1}, preventing {2} from unbooting if at his location at Nightfall.',
                    context.player, this, context.target),
            handler: context => {
                this.game.once('onSundownAfterVictoryCheck', () => {
                    if(requireBoardCard(context.target).gamelocation === this.gamelocation && requireDude(context.target).booted) {
                        this.game.addMessage('{0} prevented {1} from unbooting.', this, context.target);
                        this.untilEndOfRound(requireAbility(context), ability => ({
                            match: requireCard(context.target),
                            effect: ability.effects.doesNotUnbootAtNightfall()
                        }));
                    }
                });
            }
        });
    }
}

export = SterlingChan;
