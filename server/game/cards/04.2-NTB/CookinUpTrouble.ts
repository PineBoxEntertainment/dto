import { requireOpponent } from '../../types/cardScripts.js';
import type DrawCard = require('../../drawcard.js');
import { requireCard } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GenericTracker = require('../../EventTrackers/GenericTracker.js');
import GameActions = require('../../GameActions/index.js');
class CookinUpTrouble extends ActionCard {
    static code = '07019';
    declare tracker: GenericTracker<object>;
    setupCardAbilities() {
        this.tracker = GenericTracker.forRound(this.game, 'onDrawHandsRevealed', () => this.owner.getOpponent().isCheatin());
        this.action({
            title: 'Noon: Cookin\' Up Trouble',
            playType: ['noon'],
            condition: () => this.game.getNumberOfPlayers() > 1,
            handler: context => {
                let lookAtHandTitle = `Look at ${requireOpponent(context.player).name}'s hand to discard a card`;
                if (!this.tracker.eventHappened()) {
                    lookAtHandTitle = `Look at ${requireOpponent(context.player).name}'s hand`;
                }
                this.game.resolveGameAction(GameActions.lookAtHand({
                    player: context.player,
                    opponent: requireOpponent(context.player),
                    title: lookAtHandTitle,
                    numToShow: requireOpponent(context.player).hand.length,
                    condition: card => this.tracker.eventHappened() && this.checkIfValidForTrouble(card),
                    onSelect: (player, cards) => {
                        if (!Array.isArray(cards)) {
                            throw new TypeError('This selection requires a card collection');
                        }
                        const selectedCards = cards.map(requireCard);
                        return player.discardCards(selectedCards, () => context.game.addMessage('{0} uses {1} to look at opponent\' hand and discard {2}', player, this, selectedCards), {}, context);
                    },
                    onCancel: player => {
                        if (this.tracker.eventHappened()) {
                            context.game.addMessage('{0} uses {1} to look at opponent\' hand but did not find any card to discard', player, this);
                        }
                        else {
                            context.game.addMessage('{0} uses {1} to look at opponent\' hand', player, this);
                        }
                    },
                    context
                }), context);
            }
        });
    }
    checkIfValidForTrouble(checkedCard: DrawCard) {
        if (!(['action', 'goods', 'spell'].some(type => type === checkedCard.getType()))) {
            return false;
        }
        return !checkedCard.abilities.actions.some(action => {
            if (action.playType && (action.playType.includes('cheatin resolution'))) {
                return true;
            }
            return false;
        });
    }
}
export = CookinUpTrouble;
