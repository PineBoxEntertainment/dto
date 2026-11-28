import { requireCard } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import Factions = require('../../Constants/Factions.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class UrsulaTheWormQueen extends DudeCard {
    static code = '24051';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            location: 'any',
            targetController: 'current',
            condition: () => this.controller.getFaction() === Factions.Fearmongers,
            effect: ability.effects.reduceSelfCost('any', () => this.getNumOfHucksters())
        });
        this.action({
            title: 'Noon: Ursula, the Worm Queen',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose a Hex to reattach',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => card instanceof DrawCard && card.parent &&
                        card.parent !== this &&
                        card.parent.owner === this.controller &&
                        card.hasKeyword('hex')
                },
                cardType: ['spell']
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                const originalParent = chosenTarget.parent;
                context.player.attach(chosenTarget, this, 'ability', () => {
                    this.game.addMessage('{0} uses {1} to reattach {2} from {3} to Ursula', context.player, this, chosenTarget, originalParent);
                    if (chosenTarget.booted) {
                        context.player.discardFromHand(1, discarded => {
                            this.game.resolveGameAction(GameActions.unbootCard({ card: chosenTarget }), context).thenExecute(() => {
                                chosenTarget.resetAbilities();
                                this.game.addMessage('{0} uses {1} and discards {2} to unboot {3} and its abilities can be used another time', context.player, this, discarded, chosenTarget);
                            });
                        });
                    }
                });
            }
        });
    }
    getNumOfHucksters() {
        return this.controller.cardsInPlay.reduce((num, card) => {
            if (isDudeCard(card) && card.hasKeyword('huckster')) {
                return num + 1;
            }
            return num;
        }, 0);
    }
}
export = UrsulaTheWormQueen;
