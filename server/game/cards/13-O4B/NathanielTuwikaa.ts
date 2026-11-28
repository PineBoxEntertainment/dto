import { requireShootout, requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class NathanielTuwikaa extends DudeCard {
    static code = '21018';
    setupCardAbilities() {
        this.action({
            title: 'Noon: Nathaniel Tuwikaa',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose dude to callout',
                choosingPlayer: 'current',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: card => isDudeCard(card) && (card.gamelocation === this.gamelocation)
                },
                cardType: ['dude'],
                gameAction: 'callout'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to call out {2} and to use influence rather than bullet rating for shootout', context.player, this, chosenTarget);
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
                };
                this.game.once('onShootoutPhaseStarted', eventHandler);
                this.game.onceConditional('onCardAbilityResolved', { condition: event => event.ability === resolvedAbility }, () => this.game.removeListener('onShootoutPhaseStarted', eventHandler));
                this.game.resolveGameAction(GameActions.callOut({ caller: this, callee: chosenTarget }), context);
            }
        });
    }
}
export = NathanielTuwikaa;
