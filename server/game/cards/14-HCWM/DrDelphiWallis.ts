import { requireDude, requireContext, requireAbility } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { DudeScriptContext } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class DrDelphiWallis extends DudeCard {
    static code = '22010';
    declare private context?: DudeScriptContext & {
        defaultAbility?: boolean;
    };
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Dr. Delphi Wallis',
            playType: ['shootout'],
            cost: ability.costs.boot(card => card === this ||
                (card.isGadget() && card.parent === this)),
            target: {
                activePromptTitle: 'Choose an opposing dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    participating: true
                },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                context.player.pullForSkill(chosenTarget.getGrit(context), 'mad scientist', {
                    successHandler: context => {
                        const chosenTarget = requireDude(context.target);
                        this.context = Object.assign(context, { target: chosenTarget });
                        const abilities = [...chosenTarget.abilities.actions, ...chosenTarget.abilities.reactions].filter(ability => ability.printed);
                        if (abilities.length === 0) {
                            this.game.addMessage('{0} uses {1} on {2}, but they do not have any printed ability', context.player, this, chosenTarget);
                            return;
                        }
                        if (abilities.length > 1) {
                            const buttons = abilities.map(ability => {
                                const title = 'title' in ability && typeof ability.title === 'string' ? ability.title : undefined;
                                return { text: title, arg: title, method: 'blankAbility' };
                            });
                            this.game.promptWithMenu(context.player, this, {
                                activePrompt: {
                                    menuTitle: 'Select ability to blank',
                                    buttons: buttons
                                },
                                source: this
                            });
                        }
                        else {
                            requireContext(this.context).defaultAbility = true;
                            this.blankAbility(context.player, 'title' in abilities[0] && typeof abilities[0].title === 'string' ? abilities[0].title : undefined);
                        }
                    },
                    pullingDude: this,
                    source: this
                }, context);
            }
        });
    }
    blankAbility(player: Player, arg: string | undefined) {
        this.untilEndOfRound(requireAbility(requireContext(this.context)), ability => ({
            match: requireContext(this.context).target,
            effect: ability.effects.cannotTriggerCardAbilities(ability => 'title' in ability && ability.title === arg)
        }));
        if (requireContext(this.context).defaultAbility) {
            this.game.addMessage('{0} uses {1} on {2} to blank their ability', player, this, requireContext(this.context).target);
        }
        else {
            this.game.addMessage('{0} uses {1} on {2} to blank "{3}" ability', player, this, requireContext(this.context).target, arg);
        }
    }
}
export = DrDelphiWallis;
