import { requireCard, requireDude, requireAbility } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class TrickShooting extends ActionCard {
    static code = '24244';
    setupCardAbilities() {
        this.action({
            title: 'Trick Shooting',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose your dude',
                cardCondition: { location: 'play area', controller: 'current', participating: true },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.modifyBullets(1)
                }));
                context.player.pull((pulledCard, pulledValue, pulledSuit) => {
                    if (['hearts', 'diams'].includes(pulledSuit.toLowerCase())) {
                        this.game.resolveGameAction(GameActions.search({
                            title: 'Select 1 card to put to hand',
                            topCards: Number(chosenTarget.bullets),
                            location: ['draw deck'],
                            numToSelect: 1,
                            doNotShuffleDeck: true,
                            message: {
                                format: '{player} uses {source}, gives {targetDude} +1 bullets and looks at {cardNum} cards from the top of their deck',
                                args: {
                                    targetDude: context => context.target,
                                    cardNum: context => requireDude(context.target).bullets
                                }
                            },
                            cancelMessage: {
                                format: '{player} uses {source}, gives {targetDude} +1 bullets , looks at {cardNum} cards from the top of their deck, ' +
                                    'but does not put any card to their hand',
                                args: {
                                    targetDude: context => context.target,
                                    cardNum: context => requireDude(context.target).bullets
                                }
                            },
                            handler: (card) => {
                                if (!context.player.moveCardWithContext(requireCard(card), 'hand', context)) {
                                    this.game.addMessage('{0} cannot move a card because some effect prevents them from doing so', context.player);
                                }
                                else {
                                    this.game.addMessage('{0} uses {1} to put a card into their hand', context.player, this);
                                }
                            }
                        }), context);
                    }
                    else {
                        this.game.addMessage('{0} uses {1} and gives {2} +1 bullets but it fails because pulled card was not Hearts or Diams', context.player, this, chosenTarget);
                    }
                }, true, { context });
            }
        });
    }
}
export = TrickShooting;
