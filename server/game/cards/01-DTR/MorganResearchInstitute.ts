import type Player = require('../../player.js');
import type { DudeScriptContext } from '../../types/cardScripts.js';
import { requireContext, requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class MorganResearchInstitute extends DeedCard {
    static code = '01072';
    declare abilityContext?: DudeScriptContext;
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Morgan Research Institute',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select skilled dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: (card) => isDudeCard(card) && (card.locationCard === this && card.isSkilled())
                },
                cardType: ['dude'],
                gameAction: { or: ['increaseSkill', 'decreaseSkill'] }
            },
            handler: context => {
                this.abilityContext = Object.assign(context, { target: requireDude(context.target) });
                // Handle case when dude has more then one skill
                let skills = this.abilityContext.target.getSkills();
                if (skills.length > 1) {
                    let buttons = skills.map(skill => {
                        return { text: skill.charAt(0).toUpperCase() + skill.slice(1), arg: skill, method: 'selectSkill' };
                    });
                    this.game.promptWithMenu(context.player, this, {
                        activePrompt: {
                            menuTitle: 'Select skill',
                            buttons: buttons
                        },
                        source: this
                    });
                }
                else {
                    this.selectSkill(context.player, skills[0]);
                }
            }
        });
    }
    selectSkill(player: Player, skill: string) {
        const stored = requireContext(this.abilityContext);
        this.game.promptWithMenu(player, this, {
            activePrompt: {
                menuTitle: `Raise or lower ${skill.charAt(0).toUpperCase() + skill.slice(1)} skill?`,
                buttons: [
                    {
                        text: 'Raise by 2',
                        arg: skill,
                        method: 'raise',
                        disabled: !stored.target.allowGameAction('increaseSkill', stored)
                    },
                    {
                        text: 'Lower by 2',
                        arg: skill,
                        method: 'lower',
                        disabled: !stored.target.allowGameAction('decreaseSkill', stored)
                    }
                ]
            },
            source: this
        });
        return true;
    }
    raise(player: Player, skill: string) {
        this.applySkillEffects(player, 2, skill);
        return true;
    }
    lower(player: Player, skill: string) {
        this.applySkillEffects(player, -2, skill);
        return true;
    }
    applySkillEffects(player: Player, amount: number, skill: string) {
        const stored = requireContext(this.abilityContext);
        let text = 'raise';
        if (amount < 0) {
            text = 'lower';
        }
        this.applyAbilityEffect(requireAbility(stored), ability => ({
            match: stored.target,
            effect: [
                ability.effects.modifySkillRating(skill, amount)
            ]
        }));
        this.game.addMessage('{0} uses {1} to {2} {3}\'s {4} skill rating by 2 to current skill level of {5}', player, this, text, stored.target, skill.charAt(0).toUpperCase() + skill.slice(1), stored.target.getSkillRating(skill));
    }
}
export = MorganResearchInstitute;
