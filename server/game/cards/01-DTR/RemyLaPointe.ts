import { requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class RemyLaPointe extends DudeCard {
    static code = '01033';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Rémy LaPointe',
            playType: ['shootout'],
            cost: [
                ability.costs.payXGhostRock(() => 1, () => 5 - (Number(this.bullets) < 1 ? 1 : Number(this.bullets)))
            ],
            message: context => this.game.addMessage('{0} uses {1} to boost his bullets by {2}', context.player, this, context.grCost),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this,
                    effect: [
                        ability.effects.modifyBullets(Number(context.grCost))
                    ]
                }));
            }
        });
    }
}
export = RemyLaPointe;
