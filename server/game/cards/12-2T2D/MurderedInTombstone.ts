import { requireCard, requireDude, requireAbility } from '../../types/cardScripts.js';
import type DrawCard = require('../../drawcard.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class MurderedInTombstone extends ActionCard {
    static code = '20049';
    setupCardAbilities() {
        this.action({
            title: 'Shootout: Murdered in Tombstone',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose your dude',
                cardCondition: { location: 'play area', controller: 'current', participating: true },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to make {2} a stud', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.setAsStud()
                }));
                this.game.getPlayers().forEach(player => {
                    this.game.resolveGameAction(GameActions.search({
                        title: 'Select a Cheatin\' Resolution card to take',
                        player,
                        match: {
                            type: 'action',
                            condition: card => this.checkIfCheatinResAction(card)
                        },
                        location: ['discard pile', 'draw deck'],
                        numToSelect: 1,
                        message: {
                            format: '{player} plays {source} and searches their draw deck and discard pile to put {searchTarget} into their hand'
                        },
                        cancelMessage: {
                            format: '{player} plays {source} and searches their draw deck and discard pile, but does not find a anything'
                        },
                        handler: card => {
                            player.moveCardWithContext(requireCard(card), 'hand', context, true);
                            player.discardFromHand(1, discarded => this.game.addMessage('{0} uses {1} to discard {2} from their hand', context.player, this, discarded), {}, context);
                        }
                    }), context);
                });
            }
        });
    }
    checkIfCheatinResAction(card: DrawCard) {
        if (card.getType() !== 'action') {
            return false;
        }
        return card.abilities.actions.some(action => {
            if (action.playType && (action.playType.includes('cheatin resolution'))) {
                return true;
            }
            return false;
        });
    }
}
export = MurderedInTombstone;
