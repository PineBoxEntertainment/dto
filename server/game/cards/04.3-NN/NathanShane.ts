import { requireOpponent } from '../../types/cardScripts.js';
import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class NathanShane extends DudeCard {
    static code = '08004';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Nathan Shane',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            handler: context => {
                this.game.resolveGameAction(GameActions.lookAtHand({
                    player: context.player,
                    opponent: requireOpponent(context.player),
                    title: `Look at ${requireOpponent(context.player).name}'s hand to discard an action card`,
                    numToShow: Number(this.bullets),
                    condition: card => card.getType() === 'action',
                    onSelect: (player, cards) => {
                        if (!Array.isArray(cards)) {
                            throw new TypeError('This selection requires a card collection');
                        }
                        const selectedCards = cards.map(requireCard);
                        return player.discardCards(selectedCards, () => context.game.addMessage('{0} uses {1} to look at opponent\' hand and discard {2}', player, this, selectedCards), {}, context);
                    },
                    onCancel: player => context.game.addMessage('{0} uses {1} to look at opponent\' hand but did not find any action card to discard', player, this),
                    context
                }), context);
            }
        });
    }
}
export = NathanShane;
