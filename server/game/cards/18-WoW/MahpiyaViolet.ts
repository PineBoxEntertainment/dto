import { requireAbility, requireCard } from '../../types/cardScripts.js';
import GameActions = require('../../GameActions/index.js');
import DudeCard = require('../../dudecard.js');
class MahpiyaViolet extends DudeCard {
    static code = '26015';
    setupCardAbilities() {
        const eligible = (card: import('../../drawcard.js'), context: import('../../types/cardScripts.js').ScriptContext) =>
            card.location === 'play area' && card.owner === context.player && card.hasKeyword('Spirit') && card.gamelocation === this.gamelocation && card.allowGameAction('discard', context);
        this.action({
            title: 'Shootout: Discard a Spirit', playType: 'shootout',
            // Standard selected-card costs only allow controlled cards; this cost explicitly uses ownership.
            cost: {
                canPay: context => this.game.filterCardsInPlay(card => eligible(card, context)).length > 0,
                resolve: context => {
                    const result = { resolved: false, value: false };
                    this.game.promptForSelect(context.player, {
                        activePromptTitle: 'Choose a Spirit you own here', cardCondition: card => eligible(requireCard(card), context),
                        onSelect: (_player, card) => {
                            context.addCost('discardFromPlay', requireCard(card)); result.resolved = true; result.value = true; return true;
                        },
                        onCancel: () => {
                            result.resolved = true; return true;
                        }, source: this
                    });
                    return result;
                },
                pay: context => this.game.resolveGameAction(GameActions.discardCard({ card: requireCard(context.costs.discardFromPlay) }), context)
            },
            handler: context => this.applyAbilityEffect(requireAbility(context), ability => ({ match: this,
                effect: [ability.effects.modifyBullets(2), ability.effects.setAsStud()] }))
        });
    }
}
export = MahpiyaViolet;
