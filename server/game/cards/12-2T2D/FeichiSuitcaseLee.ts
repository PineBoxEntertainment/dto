import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class FeichiSuitcaseLee extends DudeCard {
    static code = '20012';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Feichi "Suitcase" Lee',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude'],
                gameAction: 'boot'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to boot {2}', context.player, this, chosenTarget);
                });
                if (Number(this.influence) > Number(chosenTarget.influence)) {
                    resolvedAbility.selectAnotherTarget(context.player, context, {
                        activePromptTitle: 'Choose dude to join',
                        cardCondition: { location: 'play area', controller: 'current', participating: false },
                        cardType: 'dude',
                        gameAction: 'joinPosse',
                        onSelect: (player, card) => {
                            const selectedCard = requireDude(card);
                            this.game.resolveGameAction(GameActions.joinPosse({ card: selectedCard }), context).thenExecute(() => {
                                this.game.addMessage('{0} uses {1} to join {2} to posse', player, this, selectedCard);
                            });
                            return true;
                        },
                        source: this,
                        context
                    });
                }
                else {
                    this.game.addMessage('{0} uses {1}, but he does not do anything because his influence is lower than {2}', context.player, this, chosenTarget);
                }
            }
        });
    }
}
export = FeichiSuitcaseLee;
