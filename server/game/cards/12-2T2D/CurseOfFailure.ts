import { requireContext, requireAbility, requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class CurseOfFailure extends ActionCard {
    static code = '20055';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            effect: [
                ability.effects.fullBlank,
                ability.effects.setBullets(0),
                ability.effects.setInfluence(0),
                ability.effects.setControl(0),
                ability.effects.modifyUpkeep(1),
                ability.effects.cannotIncreaseBullets('any', context => !this.equals(context.source)),
                ability.effects.cannotDecreaseBullets('any', context => !this.equals(context.source)),
                ability.effects.cannotIncreaseInfluence('any', context => !this.equals(context.source)),
                ability.effects.cannotDecreaseInfluence('any', context => !this.equals(context.source)),
                ability.effects.cannotIncreaseControl('any', context => !this.equals(context.source)),
                ability.effects.cannotDecreaseControl('any', context => !this.equals(context.source))
            ]
        });
        this.persistentEffect({
            match: this,
            effect: [
                ability.effects.cannotBeDiscarded('any', context => context.ability && context.ability.isCardAbility())
            ]
        });
        this.job({
            title: 'Curse of Failure',
            playType: 'noon',
            cost: ability.costs.bootLeader(),
            target: {
                activePromptTitle: 'Choose a dude to curse',
                cardCondition: { location: 'play area', controller: 'opponent' },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} plays {1} on {2}', context.player, this, chosenTarget);
            },
            onSuccess: (job, optionalContext) => {
                const context = requireContext(optionalContext), mark = requireDude(job.mark);
                this.lastingEffect(requireAbility(context), ability => ({
                    until: {
                        onCardAbilityResolved: event => event.ability === requireAbility(context)
                    },
                    match: this,
                    effect: ability.effects.setActionPlacementLocation(null)
                }));
                if (job.mark.location === 'play area') {
                    if (mark.attachments.length > 0) {
                        context.player.discardCards(mark.attachments, () => true, {}, context);
                    }
                    this.game.resolveGameAction(GameActions.sendHome({ card: mark }), context);
                    context.player.attach(this, mark, 'ability', () => {
                        this.game.addMessage('{0} uses {1} to attach it to {2}', context.player, this, job.mark);
                    });
                }
            }
        });
    }
}
export = CurseOfFailure;
