import { requireOpponent } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import { requireContext, requireShootout } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class MichaelTheBadgerDodge extends DudeCard {
    static code = '10006';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'current',
            condition: () => this.hasAttachmentWithKeywords(['melee', 'weapon']),
            match: this,
            effect: [
                ability.effects.setAsStud()
            ]
        });
        this.action({
            title: 'Michael "The Badger" Dodge',
            playType: ['shootout'],
            cost: [
                ability.costs.bootSelf()
            ],
            target: {
                activePromptTitle: 'Choose an opposing Dude',
                choosingPlayer: 'current',
                cardCondition: {
                    inOpposingPosse: true,
                    controller: 'opponent',
                    condition: card => isDudeCard(card) && (!card.booted)
                },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to boot {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context).thenExecute(() => {
                    const opposingUnbootedDudes = this.unbootedDudeCount(requireOpponent(context.player));
                    const unbootedDudes = this.unbootedDudeCount(context.player);
                    if (opposingUnbootedDudes > unbootedDudes) {
                        this.applyAbilityEffect(resolvedAbility, ability => ({
                            match: this,
                            effect: [
                                ability.effects.modifyBullets(-3)
                            ]
                        }));
                        this.game.addMessage('{0} uses {1} who\'s bullets are lowered because there are more opposing unbooted dudes', context.player, this);
                    }
                    context.player.pull((pulledCard, pulledValue, pulledSuit) => {
                        if (pulledSuit === 'Clubs') {
                            this.game.addMessage('{0} uses {1} but fails to lower the bullets of {2}', context.player, this, chosenTarget);
                        }
                        else {
                            chosenTarget.applyAbilityEffect(resolvedAbility, ability => ({
                                match: chosenTarget,
                                effect: [
                                    ability.effects.modifyBullets(-3)
                                ]
                            }));
                            this.game.addMessage('{0} uses {1} to lower the bullets of {2} by 3', context.player, this, chosenTarget);
                        }
                    }, true, { context });
                });
            }
        });
    }
    unbootedDudeCount(player: Player) {
        return requireContext(requireShootout(this.game).getPosseByPlayer(player)).getDudes(dude => !dude.booted).length;
    }
}
export = MichaelTheBadgerDodge;
