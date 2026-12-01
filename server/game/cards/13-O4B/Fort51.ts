import { requireAbility, requireDude } from '../../types/cardScripts.js';
import type { CardScriptEvent } from '../../types/gameEvents.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import OutfitCard = require('../../outfitcard.js');
class Fort51 extends OutfitCard {
    static code = '21004';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction<CardScriptEvent<'onGadgetInvented'>>({
            when: {
                onGadgetInvented: event => (event.gadget.hasKeyword('Weapon') || isDudeCard(event.gadget)) && event.context?.player === this.controller
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Select a dude',
                    waitingPromptTitle: 'Waiting for opponent to select dude',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' && card.controller !== this.controller && this.isAllowedInfluence(Number(card.influence), Number(context.event.gadget.getPrintedStat('cost')))),
                    cardType: 'dude',
                    gameAction: 'addBounty',
                    onSelect: (player, card) => {
                        const selectedCard = requireDude(card);
                        this.game.resolveGameAction(GameActions.addBounty({ card: selectedCard, amount: 1 }), context).thenExecute(() => {
                            this.game.addMessage('{0} gives {1} 1 bounty thanks to {2}', player, selectedCard, this);
                        });
                        return true;
                    }
                });
            }
        });
        this.action({
            title: 'Noon: Remove Bounty',
            playType: 'noon',
            cost: [ability.costs.bootSelf(), ability.costs.boot(card => card.hasKeyword('gadget') && card.controller === this.controller && !card.isAtHome())],
            target: {
                activePromptTitle: 'Select a dude',
                waitingPromptTitle: 'Waiting for opponent to select a dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    wanted: true
                },
                cardType: ['dude'],
                gameAction: 'removeBounty'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.removeBounty({
                    card: chosenTarget, amount: 1
                })).thenExecute(() => {
                    context.player.modifyGhostRock(1);
                    this.game.addMessage('{0} uses {1} to boot {2}, take 1 bounty from {3}, and gain 1 GR', context.player, this, context.costs.boot, chosenTarget);
                });
                this.game.promptForYesNo(context.player, {
                    title: 'Do you want to discard a card?',
                    onYes: () => {
                        context.player.discardFromHand(1, discarded => {
                            this.game.addMessage('{0} uses {1} to discard {2}', context.player, this, discarded);
                        }, { title: this.title });
                    }
                });
            }
        });
    }
    isAllowedInfluence(influence: number, cost: number) {
        return influence < cost;
    }
}
export = Fort51;
