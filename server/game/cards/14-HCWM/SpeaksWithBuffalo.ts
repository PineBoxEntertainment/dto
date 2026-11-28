import { requireShootout, requireContext, requireCard, requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class SpeaksWithBuffalo extends DudeCard {
    static code = '22019';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.job({
            title: 'Speaks-with-Buffalo',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Mark opposing dude',
                cardCondition: { location: 'play area', controller: 'opponent' },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} plays {1} on {2}', requireContext(context).player, this, chosenTarget);
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                const eventHandler = () => {
                    this.lastingEffect(resolvedAbility, ability => ({
                        until: {
                            onShootoutPhaseFinished: () => true
                        },
                        match: requireShootout(this.game),
                        effect: ability.effects.useInfluenceForShootout()
                    }), context.causedByPlayType);
                    this.lastingEffect(resolvedAbility, ability => ({
                        until: {
                            onShootoutPhaseFinished: () => true
                        },
                        match: this,
                        effect: ability.effects.setAsStud()
                    }), context.causedByPlayType);
                    this.game.addMessage('{0}\'s dude {1} becomes a stud and for this shootout influence is used instead of bullet rating', context.player, this);
                };
                this.game.once('onShootoutPhaseStarted', eventHandler);
                this.game.onceConditional('onCardAbilityResolved', { condition: event => event.ability === resolvedAbility }, () => this.game.removeListener('onShootoutPhaseStarted', eventHandler));
            },
            onSuccess: (job, optionalContext) => {
                const context = requireContext(optionalContext);
                this.game.resolveGameAction(GameActions.unbootCard({ card: this }), context);
                this.game.resolveGameAction(GameActions.drawCards({ player: context.player, amount: 2 }), context).thenExecute(() => {
                    this.game.promptForSelect(this.controller, {
                        promptTitle: this.title,
                        activePromptTitle: 'Select 2 cards to discard',
                        waitingPromptTitle: 'Waiting for opponent to discard cards',
                        numCards: 2,
                        multiSelect: true,
                        mode: 'exactly',
                        cardCondition: card => card.location === 'hand' && card.controller === this.controller,
                        onSelect: (p, cards) => {
                            if(!Array.isArray(cards)) {
                                throw new TypeError('This selection requires a card collection');
                            }
                            const selectedCards = cards.map(requireCard);
                            p.discardCards(selectedCards, () => {
                                this.game.addMessage('{0} draws 2 cards and then discards {1} thanks to the {2}', p, selectedCards, this);
                            }, {}, context);
                            return true;
                        }
                    });
                });
            }
        });
    }
}
export = SpeaksWithBuffalo;
