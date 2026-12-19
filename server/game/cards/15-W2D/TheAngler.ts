import { requireDude, requireCard, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class TheAngler extends DudeCard {
    static code = '23012';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Call Out',
            playType: 'noon',
            target: {
                // The target-level location was ignored by the legacy selector.
                cardCondition: card => this.isInSameLocation(card) && isDudeCard(card) && card.value === this.value && isDudeCard(card) && card.controller !== this.controller,
                gameAction: 'callout'
            },
            message: context => {
                const chosenTarget = requireCard(context.target);
                this.game.addMessage('{0} uses {1} to call out {2}', this.controller, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveGameAction(GameActions.callOut({ caller: this, callee: requireDude(chosenTarget) }), context);
            }
        });
        this.action({
            title: 'Change Value',
            playType: 'noon',
            cost: ability.costs.discardFromHand(),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this,
                    effect: ability.effects.setValue(Number(requireCard(context.costs.discardFromHand).value))
                }));
                this.game.addMessage('{0} uses {1} to change his value to {2}', context.player, this, requireCard(context.costs.discardFromHand).value);
            }
        });
    }
}
export = TheAngler;
