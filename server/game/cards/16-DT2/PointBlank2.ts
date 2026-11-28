import { requireOpponent, requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class PointBlank2 extends ActionCard {
    static code = '24257';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Resolution: Point Blank',
            playType: 'resolution',
            choosePlayer: false,
            cost: [
                ability.costs.boot(card => isDudeCard(card) &&
                    card.isStud() && !card.isToken() &&
                    card.isParticipating())
            ],
            handler: context => {
                const resolvedAbility = requireAbility(context);
                resolvedAbility.selectAnotherTarget(requireOpponent(context.player), context, {
                    activePromptTitle: 'Select a dude to ace',
                    cardCondition: { location: 'play area', controller: requireOpponent(context.player), participating: true, condition: card => isDudeCard(card) && (Number(card.bullets) < Number(requireDude(context.costs.boot).bullets)) },
                    cardType: 'dude',
                    gameAction: 'ace',
                    onSelect: (opponent, cardToAce) => {
                        const selectedCardToAce = requireDude(cardToAce);
                        this.game.resolveGameAction(GameActions.aceCard({ card: selectedCardToAce }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} and boots {2}, forcing {3} to ace {4}', context.player, this, context.costs.boot, opponent, selectedCardToAce);
                        });
                        return true;
                    },
                    source: this
                });
            }
        });
    }
}
export = PointBlank2;
