import {requireShootout, requireOpponent} from '../../types/cardScripts.js';
import {requireAbility} from '../../types/cardScripts.js';
import TechniqueCard = require('../../techniquecard.js');

class GreatSageMatchingHeaven extends TechniqueCard {
    static code = '18037';
    setupCardAbilities() {
        this.techniqueAction({
            title: 'Great Sage Matching Heaven',
            playType: ['shootout'],
            combo: () =>
                requireShootout(this.game).getPosseStat(this.controller, 'influence') >= requireShootout(this.game).getPosseStat(requireOpponent(this.controller), 'influence'),
            onSuccess: (context) => {
                const resolvedAbility = requireAbility(context);

                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: context.kfDude,
                    effect: [
                        ability.effects.modifyInfluence(1),
                        ability.effects.addKeyword('harrowed')
                    ]
                }));
                this.game.addMessage('{0} uses {1} to give {2} +1 influence and Harrowed keyword', context.player, this, context.kfDude);
            }
        });
    }
}

export = GreatSageMatchingHeaven;
