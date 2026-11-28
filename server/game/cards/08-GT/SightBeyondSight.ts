import { requireOpponent } from '../../types/cardScripts.js';
import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class SightBeyondSight extends SpellCard {
    static code = '14030';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Sight Beyond Sight',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            difficulty: 7,
            onSuccess: context => {
                this.game.resolveGameAction(GameActions.lookAtHand({
                    player: context.player,
                    opponent: requireOpponent(context.player),
                    title: `Look at ${requireOpponent(context.player).name}'s hand to ace a card`,
                    numToShow: 2,
                    condition: card => !card.isUnique(),
                    onSelect: (player, cards) => {
                        if (!Array.isArray(cards)) {
                            throw new TypeError('This selection requires a card collection');
                        }
                        const selectedCards = cards.map(requireCard);
                        return this.game.resolveGameAction(GameActions.aceCard({ card: this }), context).thenExecute(() => {
                            player.aceCards(selectedCards, () => context.game.addMessage('{0} uses {1} to look at opponent\'s hand and ace itself to ace {2}', player, this, selectedCards), {}, context);
                        });
                    },
                    onCancel: player => context.game.addMessage('{0} uses {1} to look at opponent\'s hand but did not ace any card', player, this),
                    context
                }), context);
            }
        });
    }
}
export = SightBeyondSight;
