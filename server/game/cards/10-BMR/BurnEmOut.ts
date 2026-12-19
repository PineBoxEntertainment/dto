import {requireContext, requireOpponent} from '../../types/cardScripts.js';
import {requireCard} from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');

class BurnEmOut extends ActionCard {
    static code = '18034';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.job({
            title: 'Burn \'Em Out',
            playType: 'noon',
            cost: ability.costs.bootLeader(),
            target: {
                activePromptTitle: 'Select outfit to burn',
                cardCondition: { location: 'play area', controller: 'opponent' },
                cardType: 'outfit',
                autoSelect: true
            },
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} plays {1} marking {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                this.game.once('onLeaderPosseFormed', event =>
                    event.shootout.actOnLeaderPosse(dude => this.game.resolveGameAction(GameActions.addBounty({ card: dude }), context)));
            },
            onSuccess: (job, jobContext) => {
                const context = requireContext(jobContext);
                this.game.resolveGameAction(GameActions.lookAtHand({
                    player: context.player,
                    opponent: requireOpponent(context.player),
                    title: `Look at ${requireOpponent(context.player).name}'s hand to ace a card`,
                    numToShow: requireOpponent(context.player).hand.length,
                    onSelect: (player, cards) => {
                        if(!Array.isArray(cards)) {
                            throw new TypeError('This selection requires a card collection');
                        }
                        const selectedCards = cards.map(requireCard);
                        return player.aceCards(selectedCards, () =>
                            context.game.addMessage('{0} uses {1} to ace {2} from {3}\'s hand',
                                context.player, this, selectedCards, requireOpponent(context.player)), {}, context);
                    },
                    onCancel: () =>
                        context.game.addMessage('{0} uses {1}, but does not ace any card', context.player, this),
                    context

                }), context);
            }
        });
    }
}

export = BurnEmOut;
