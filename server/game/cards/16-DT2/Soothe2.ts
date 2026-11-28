import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
import GameActions = require('../../GameActions/index.js');
class Soothe2 extends SpellCard {
    static code = '24199';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Unboot a Dude',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select a Dude to unboot',
                waitingPromptTitle: 'Waiting for opponent to select a dude',
                cardCondition: { location: 'play area', condition: card => isDudeCard(card) && ((card.gamelocation === this.gamelocation ||
                        card.isAdjacent(this.gamelocation)) && card.booted) },
                cardType: ['dude'],
                gameAction: 'unboot'
            },
            difficulty: 8,
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.bootCard({ card: requireDude(this.parent) }), context).thenExecute(() => {
                    this.game.resolveGameAction(GameActions.unbootCard({ card: chosenTarget }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to boot {2} and unboot {3}', context.player, this, this.parent, chosenTarget);
                    });
                });
            },
        });
    }
}
export = Soothe2;
