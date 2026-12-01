import DrawCard = require('../../drawcard.js');
import {requireCard} from '../../types/cardScripts.js';
import {requireDude, requireAbility} from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');

class HydroPuncher extends GoodsCard {
    static code = '18028';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            condition: () => this.parent instanceof DrawCard && this.parent.getAttachmentsByKeywords(['weapon']).length === 2,
            effect: ability.effects.setAsStud()
        });
        this.whileAttached({
            effect: ability.effects.changeWeaponLimitFunction(() => {
                this.weaponCheck();
                return undefined;
            })
        });
        this.action({
            title: 'Hydro-Puncher',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to punch {2} and boot them',
                    context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);

                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context);
                if(chosenTarget.hasAttachment()) {
                    resolvedAbility.selectAnotherTarget(context.player, context, {
                        activePromptTitle: 'Choose an attachment',
                        waitingPromptTitle: 'Waiting for opponent to choose an attachment',
                        cardCondition: card => card instanceof DrawCard && card.parent === chosenTarget,
                        cardType: ['goods', 'spell', 'action'],
                        onSelect: (player, card) => {
                            const selectedCard = requireCard(card);

                            this.game.resolveGameAction(GameActions.bootCard({ card: selectedCard }), context).thenExecute(() =>
                                this.game.addMessage('{0} boots also {1} as result of {3}', player, selectedCard, this));
                            return true;
                        }
                    });
                }
            }
        });
    }

    weaponCheck() {
        const weapons = requireDude(this.parent).getAttachmentsByKeywords(['weapon']);
        if(!weapons || weapons.length < 2) {
            return;
        }
        if(requireDude(this.parent).hasKeyword('gadget') && weapons.length === 2) {
            return;
        }
        if(weapons[0].hasKeyword('melee') && weapons[1].hasKeyword('melee') && weapons.length === 2) {
            return;
        }
        this.discardOverLimit(weapons);
    }

    discardOverLimit(weapons: DrawCard[]) {
        this.game.promptForSelect(this.controller, {
            activePromptTitle: 'Select weapon to discard to meet the limit',
            waitingPromptTitle: 'Waiting for opponent to discard weapon over limit',
            cardCondition: card => weapons.some(weapon => weapon === card),
            onSelect: (player, card) => {
                const selectedCard = requireCard(card);

                this.game.resolveGameAction(GameActions.discardCard({ card: selectedCard })).thenExecute(() => {
                    this.game.addMessage('{0} discards weapon {1} that is over the limit', player, selectedCard);
                    if(selectedCard !== this) {
                        this.weaponCheck();
                    }
                });
                return true;
            }
        });
    }
}

export = HydroPuncher;
