import {requireCard} from '../../types/cardScripts.js';
import {isDudeCard} from '../../types/physicalCards.js';
import {requireDude} from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');

class FatherTolarios extends DudeCard {
    static code = '18015';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Father Tolarios',
            playType: ['noon'],
            cost: ability.costs.discardFromHand(),
            target: {
                activePromptTitle: 'Choose a wanted dude',
                choosingPlayer: 'current',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    wanted: true,
                    condition: (card) => isDudeCard(card) && (card.isNearby(this.gamelocation))
                },
                cardType: ['dude'],
                gameAction: 'removeBounty',
                ifAble: true
            },
            message: context => {
                const chosenTarget = requireDude(context.target);

                if(chosenTarget) {
                    this.game.addMessage('{0} uses {1}, discards {2} and lowers bounty on {3} to search their deck and discard pile',
                        context.player, this, context.costs.discardFromHand, chosenTarget);
                } else {
                    this.game.addMessage('{0} uses {1} and discards {2}',
                        context.player, this, context.costs.discardFromHand, chosenTarget);
                }
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);

                if(chosenTarget) {
                    this.game.resolveGameAction(GameActions.removeBounty({ card: chosenTarget }), context).thenExecute(() => {
                        this.game.resolveGameAction(
                            GameActions.search({
                                title: 'Select a Miracle or Mystical goods',
                                match: {
                                    keyword: ['Miracle', 'Mystical'],
                                    not: { keyword: 'Unique'},
                                    type: ['goods', 'spell']
                                },
                                location: ['draw deck', 'discard pile'],
                                numToSelect: 1,
                                cancelMessage: {
                                    format: '{player} does not put anything into hand after searching their deck and discard pile'
                                },
                                handler: card => {
                                    if(context.player.moveCardWithContext(requireCard(card), 'hand', context)) {
                                        this.game.addMessage('{0} puts {1} to their hand using the {2}', context.player, card, this);
                                    }
                                }
                            }),
                            context
                        );
                    });
                }
            }
        });
    }
}

export = FatherTolarios;
