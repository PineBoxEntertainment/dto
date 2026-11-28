import type Player = require('../../player.js');
import type { DudeScriptContext } from '../../types/cardScripts.js';
import { requireContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import { requirePull, requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class ElanderBoldman extends DudeCard {
    static code = '01027';
    declare context?: DudeScriptContext;
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Elander Boldman',
            playType: ['shootout'],
            cost: ability.costs.pull(),
            target: {
                activePromptTitle: 'Choose a dude',
                choosingPlayer: 'current',
                cardCondition: {
                    location: 'play area',
                    participating: true,
                    condition: card => isDudeCard(card) && (card.hasAttachmentWithKeywords(['Gadget', 'Weapon']))
                },
                cardType: ['dude']
            },
            message: context => {
                const resolvedPull = requirePull(context);
                if (resolvedPull.pulledSuit.toLowerCase() === 'clubs') {
                    this.game.addMessage('{0} uses {1} to pull {2} and discards {3} because pulled card is a club', context.player, this, resolvedPull.pulledCard, context.target);
                }
                else {
                    this.game.addMessage('{0} uses {1} to pull {2} and gives {3}\'s Weapon Gadget +3 bullets ', context.player, this, resolvedPull.pulledCard, context.target);
                }
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                const resolvedPull = requirePull(context);
                if (resolvedPull.pulledSuit.toLowerCase() === 'clubs') {
                    this.game.resolveGameAction(GameActions.discardCard({ card: chosenTarget }), context);
                }
                else {
                    let weapons = chosenTarget.getAttachmentsByKeywords(['Gadget', 'Weapon']);
                    if (weapons.length > 1) {
                        this.context = Object.assign(context, { target: requireDude(context.target) });
                        let buttons = weapons.map(weapon => {
                            return {
                                text: weapon.title, method: 'giveBullets', arg: weapon.uuid
                            };
                        });
                        this.game.promptWithMenu(context.player, this, {
                            activePrompt: {
                                menuTitle: 'Choose weapon to boost',
                                buttons: buttons
                            },
                            source: this
                        });
                    }
                    else {
                        this.applyAbilityEffect(resolvedAbility, ability => ({
                            match: weapons[0],
                            effect: [
                                ability.effects.modifyBullets(3)
                            ]
                        }));
                    }
                }
            }
        });
    }
    giveBullets(player: Player, arg: string) {
        const stored = requireContext(this.context);
        let weapon = stored.target.getAttachmentsByKeywords(['Gadget', 'Weapon']).filter(weapon => weapon.uuid === arg);
        this.applyAbilityEffect(requireAbility(stored), ability => ({
            match: weapon,
            effect: [
                ability.effects.modifyBullets(3)
            ]
        }));
    }
}
export = ElanderBoldman;
