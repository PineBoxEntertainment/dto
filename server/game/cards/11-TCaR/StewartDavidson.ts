import { requireOpponent, requireDude } from '../../types/cardScripts.js';
import type { ScriptContext } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class StewartDavidson extends DudeCard {
    static code = '19011';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Stewart Davidson',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.discardFromHand(),
                ability.costs.payGhostRock(context => Number(requireDude(context.target).influence), false, context => this.minInfNotWanted(context))
            ],
            target: {
                activePromptTitle: 'Choose a dude to get bounty',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    wanted: false,
                    condition: (card, context) => card instanceof DudeCard && Number(card.influence) <= context.player.getSpendableGhostRock({
                        activePlayer: context.player,
                        context
                    })
                },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to add 1 bounty to {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.addBounty({ card: chosenTarget }), context);
            }
        });
    }
    minInfNotWanted(context: ScriptContext) {
        if (this.game.getNumberOfPlayers() === 1) {
            return 0;
        }
        return this.game.getDudesInPlay(requireOpponent(context.player)).reduce((minInf, dude) => {
            if (dude.isWanted() || Number(dude.influence) > minInf) {
                return minInf;
            }
            return Number(dude.influence);
        }, 999);
    }
}
export = StewartDavidson;
