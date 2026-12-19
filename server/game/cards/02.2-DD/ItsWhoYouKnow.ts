import { requireShootout } from '../../types/cardScripts.js';
import { requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class ItsWhoYouKnow extends ActionCard {
    static code = '03019';
    setupCardAbilities() {
        this.action({
            title: '... It\'s Who You Know',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose your dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'current'
                },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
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
                        match: chosenTarget,
                        effect: ability.effects.setAsStud()
                    }), context.causedByPlayType);
                    this.game.addMessage('{0}\'s dude {1} becomes a stud and for this shootout influence is used instead of bullet rating', context.player, chosenTarget);
                };
                this.game.once('onShootoutPhaseStarted', eventHandler);
                this.game.onceConditional('onCardAbilityResolved', { condition: event => event.ability === resolvedAbility }, () => this.game.removeListener('onShootoutPhaseStarted', eventHandler));
                this.game.promptForSelect(context.player, {
                    activePromptTitle: 'Select dude to call out',
                    waitingPromptTitle: 'Waiting for opponent to select dude',
                    cardCondition: card => isDudeCard(card) && card.location === 'play area' &&
                        card.gamelocation === chosenTarget.gamelocation &&
                        card.controller !== this.controller,
                    cardType: 'dude',
                    gameAction: 'callout',
                    onSelect: (player, card) => {
                        const selectedCard = requireDude(card);
                        this.game.addMessage('{0} uses {1} and chooses {2} to call out {3}', context.player, this, chosenTarget, selectedCard);
                        this.game.resolveGameAction(GameActions.callOut({ caller: chosenTarget, callee: selectedCard }), context);
                        return true;
                    }
                });
            }
        });
    }
}
export = ItsWhoYouKnow;
