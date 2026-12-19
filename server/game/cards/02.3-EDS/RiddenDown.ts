import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import { requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class RiddenDown extends ActionCard {
    static code = '04019';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Ridden Down',
            playType: ['noon'],
            cost: ability.costs.boot(card => card.location === 'play area' &&
                card.controller === this.owner &&
                card.hasKeyword('horse')),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Select a dude to send home',
                    waitingPromptTitle: 'Waiting for opponent to select dude',
                    cardCondition: card => isDudeCard(card) && (!card.hasHorse() &&
                        card.gamelocation === requireDude(context.costs.boot).gamelocation),
                    cardType: 'dude',
                    gameAction: ['sendHome', 'boot'],
                    onSelect: (player, card) => {
                        const selectedCard = requireDude(card);
                        this.game.resolveGameAction(GameActions.sendHome({ card: selectedCard }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} and boots {2} to send {3} home booted', player, this, requireDude(context.costs.boot), selectedCard);
                        });
                        return true;
                    }
                });
            }
        });
    }
}
export = RiddenDown;
