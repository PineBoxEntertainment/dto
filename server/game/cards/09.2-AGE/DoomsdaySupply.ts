import DrawCard = require('../../drawcard.js');
import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import { requireCard, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class DoomsdaySupply extends GoodsCard {
    static code = '16013';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.attachmentRestriction(card => this.game.isHome(card.uuid, this.controller));
        this.action({
            title: 'Noon/Shootout: Doomsday Supply',
            playType: ['noon', 'shootout'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.discardSelf()
            ],
            target: {
                activePromptTitle: 'Select goods card',
                cardCondition: {
                    location: 'discard pile',
                    controller: 'current',
                    condition: (card, context) => card instanceof DrawCard && card !== this &&
                        context.player.getSpendableGhostRock({
                            activePlayer: context.player,
                            context
                        }) >= Number(card.cost) - 2
                },
                cardType: ['goods']
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                const resolvedAbility = requireAbility(context);
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Select a dude',
                    waitingPromptTitle: 'Waiting for opponent to select dude',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                        card.controller === this.controller &&
                        (!this.game.shootout || card.isParticipating())),
                    cardType: 'dude',
                    onSelect: (player, dude) => {
                        const selectedDude = requireDude(dude);
                        this.game.resolveStandardAbility(StandardActions.putIntoPlay({
                            playType: 'ability',
                            abilitySourceType: 'card',
                            targetParent: selectedDude,
                            reduceAmount: 2
                        }, () => {
                            this.game.addMessage('{0} uses {1} to attach {2} from discard pile to {3}', player, this, chosenTarget, selectedDude);
                        }), player, chosenTarget);
                        return true;
                    },
                    source: this
                });
            }
        });
    }
}
export = DoomsdaySupply;
