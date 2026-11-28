import { requireCard, requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class ExultantTranslocation extends SpellCard {
    static code = '20044';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Noon: Exultant Translocation',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose your other dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => isDudeCard(card) && (card.gamelocation !== this.gamelocation)
                },
                cardType: ['dude'],
                gameAction: 'moveDude'
            },
            actionContext: { card: this.parent, gameAction: 'moveDude' },
            difficulty: 6,
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                const originalLocation = this.gamelocation;
                let action = GameActions.simultaneously([
                    GameActions.moveDude({
                        card: requireDude(this.parent),
                        targetUuid: chosenTarget.gamelocation
                    }),
                    GameActions.moveDude({
                        card: chosenTarget,
                        targetUuid: originalLocation
                    })
                ]);
                this.game.resolveGameAction(action).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to swap locations of {2} and {3}', context.player, this, this.parent, chosenTarget);
                });
                if ((requireDude(this.parent).booted || chosenTarget.booted) &&
                    Number(context.totalPullValue) - 6 >= Number(context.difficulty)) {
                    resolvedAbility.selectAnotherTarget(context.player, context, {
                        activePromptTitle: 'Select a dude to unboot',
                        waitingPromptTitle: 'Waiting for opponent to select card',
                        cardCondition: card => isDudeCard(card) && (card === this.parent || card === chosenTarget) &&
                            card.booted,
                        gameAction: 'unboot',
                        onSelect: (player, card) => {
                            const selectedCard = requireCard(card);
                            this.game.resolveGameAction(GameActions.unbootCard({ card: selectedCard }), context).thenExecute(() => {
                                this.game.addMessage('{0} uses {1} to unboot {2}', player, this, selectedCard);
                            });
                            return true;
                        },
                        source: this
                    });
                }
            },
        });
    }
}
export = ExultantTranslocation;
