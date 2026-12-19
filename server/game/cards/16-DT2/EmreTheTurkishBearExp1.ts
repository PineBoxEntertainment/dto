import { requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
// TODO M2 use repeatableShootout once it is implemented
class EmreTheTurkishBearExp1 extends DudeCard {
    static code = '24019';
    declare private reactUsed?: boolean;
    setupCardAbilities() {
        this.reaction({
            title: 'Emre, The Turkish Bear',
            repeatable: true,
            when: {
                onPullSuccess: event => this.game.shootout && !this.reactUsed &&
                    event.pullingDude === this &&
                    event.source && event.source.hasKeyword('technique')
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.reactUsed = true;
                context.player.drawCardsToHand(1, context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this,
                    effect: [
                        ability.effects.modifyBullets(1)
                    ]
                }));
                this.game.once('onShootoutPhaseFinished', () => this.reactUsed = false);
            }
        });
    }
}
export = EmreTheTurkishBearExp1;
