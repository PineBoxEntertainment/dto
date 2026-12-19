import { requireContext } from '../../types/cardScripts.js';
import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class FiddleGame extends ActionCard {
    static code = '14033';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            effect: ability.effects.modifyProduction(2)
        });
        this.traitReaction({
            ignoreActionCosts: true,
            location: 'play area',
            when: {
                onCardAbilityResolved: event => event.context.player !== this.controller &&
                    event.ability.isCardAbility() &&
                    event.ability.playTypePlayed() === 'cheatin resolution'
            },
            handler: context => {
                this.game.resolveGameAction(GameActions.discardCard({ card: this }), context).thenExecute(() => {
                    this.game.addMessage('{0} discards {1} because a Cheatin\' Resolution was used against them', context.player, this, context.target);
                });
            }
        });
        this.job({
            title: 'Noon: Fiddle Game',
            playType: 'noon',
            cost: ability.costs.bootLeader(),
            target: 'currentHome',
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} plays {1} on {2}', context.player, this, chosenTarget);
            },
            onSuccess: (job, jobContext) => {
                const context = requireContext(jobContext);
                context.player.attach(this, context.player.getOutfitCard(), 'ability', () => {
                    this.game.addMessage('{0} attaches {1} to their home', context.player, this, context.target);
                });
            }
        });
    }
}
export = FiddleGame;
