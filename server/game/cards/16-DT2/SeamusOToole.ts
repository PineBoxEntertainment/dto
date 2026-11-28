import { requireContext, requireDude, requirePull, requireAbility } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { DudeScriptContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class SeamusOToole extends DudeCard {
    static code = '24029';
    declare private context?: DudeScriptContext;
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Seamus O\'Toole',
            playType: ['shootout'],
            cost: ability.costs.pull(),
            target: {
                activePromptTitle: 'Choose a dude',
                choosingPlayer: 'current',
                cardCondition: {
                    location: 'play area',
                    participating: true,
                    controller: 'current',
                    condition: card => isDudeCard(card) && (card.hasAttachmentWithKeywords(['Gadget', 'Weapon']))
                },
                cardType: ['dude']
            },
            message: context => {
                if (requirePull(context).pulledSuit.toLowerCase() === 'clubs') {
                    this.game.addMessage('{0} uses {1} to pull {2} and reduces {3} to zero draw because pulled card is a club', context.player, this);
                }
                else {
                    this.game.addMessage('{0} uses {1} to pull {2} and gives {3}\'s Weapon Gadget +2 bullets ', context.player, this);
                }
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                if (requirePull(context).pulledSuit.toLowerCase() === 'clubs') {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: chosenTarget,
                        effect: [
                            ability.effects.setBullets(0),
                            ability.effects.setAsDraw()
                        ]
                    }));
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
                            effect: ability.effects.modifyBullets(2)
                        }));
                    }
                }
            }
        });
    }
    giveBullets(_player: Player, arg: string) {
        let weapon = requireContext(this.context).target.getAttachmentsByKeywords(['Gadget', 'Weapon']).filter(weapon => weapon.uuid === arg);
        this.applyAbilityEffect(requireAbility(requireContext(this.context)), ability => ({
            match: weapon,
            effect: ability.effects.modifyBullets(2)
        }));
    }
}
export = SeamusOToole;
