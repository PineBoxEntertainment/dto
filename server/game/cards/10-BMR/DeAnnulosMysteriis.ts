import DrawCard = require('../../drawcard.js');
import type {GameEvent} from '../../types/gameEvents.js';
import {requireCard, requireAbility} from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
import JobAction = require('../../jobaction.js');

class DeAnnulosMysteriis extends GoodsCard {
    static code = '18030';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: De Annulos Mysteriis',
            playType: ['noon'],
            cost: ability.costs.aceSelf(),
            target: {
                activePromptTitle: 'Select Job card marking location',
                cardCondition: {
                    location: 'discard pile',
                    controller: 'current',
                    condition: card => this.isJobActionCard(card)
                },
                cardType: ['action']
            },
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} uses {1} and aces it to play {2} from discard',
                    context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                const resolvedAbility = requireAbility(context);

                if(context.player.moveCardWithContext(chosenTarget, 'hand', context, true)) {
                    const eventHandler = (event: GameEvent<'onShootoutPhaseStarted'>) => {
                        this.untilEndOfShootoutPhase(resolvedAbility, ability => ({
                            match: event.shootout.leader,
                            effect: [
                                ability.effects.setAsStud(),
                                ability.effects.modifyBullets(1)
                            ]
                        }));
                        this.game.addMessage('{0} makes {1} a stud and gives them +1 bullets thanks to {2}',
                            context.player, event.shootout.leader, this);
                    };
                    this.game.once('onShootoutPhaseStarted', eventHandler);
                    chosenTarget.useAbility(context.player, {
                        doNotMarkActionAsTaken: true
                    });
                    this.game.onceConditional('onCardAbilityResolved', { condition: event => event.ability === resolvedAbility },
                        () => this.game.removeListener('onShootoutPhaseStarted', eventHandler));
                }
            }
        });
    }

    isJobActionCard(card: unknown) {
        if(!(card instanceof DrawCard)) {
            return false;
        }
        if(card.getType() !== 'action') {
            return false;
        }
        return card.abilities.actions.some(action => action instanceof JobAction);
    }
}

export = DeAnnulosMysteriis;
