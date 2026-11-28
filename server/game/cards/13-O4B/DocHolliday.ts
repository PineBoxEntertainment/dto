import { requireContext, requireAbility, requireDude, requireShootout } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { ScriptContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import LegendCard = require('../../legendcard.js');
class DocHolliday extends LegendCard {
    static code = '21007';
    private abilityContext?: ScriptContext;
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.game.shootout &&
                this.owner.equals(this.game.shootout.leaderPlayer) && !this.isSpellcasterInLeaderPosse(),
            match: this.owner,
            effect: [
                ability.effects.modifyPosseStudBonus(-2)
            ]
        });
        this.action({
            title: 'Doc Holliday',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            targets: {
                receiver: {
                    activePromptTitle: 'Select dude to receive bonus',
                    cardCondition: { location: 'play area', participating: true },
                    cardType: ['dude']
                },
                spellcaster: {
                    activePromptTitle: 'Select spellcaster',
                    cardCondition: { location: 'play area', participating: true, condition: card => isDudeCard(card) && (card.isSpellcaster()) },
                    cardType: ['dude'],
                    autoSelect: true
                }
            },
            handler: context => {
                this.abilityContext = context;
                let skills = requireDude(context.targets.getTarget('spellcaster')).getSkills(true);
                if (skills.length === 1) {
                    this.performDocMagic(context.player, skills[0]);
                }
                else {
                    let buttons = skills.map(skill => {
                        let buttonText = skill.charAt(0).toUpperCase() + skill.slice(1) + ' ' +
                            requireDude(context.targets.getTarget('spellcaster')).getSkillRating(skill);
                        return { text: buttonText, arg: skill, method: 'performDocMagic' };
                    });
                    this.game.promptWithMenu(context.player, this, {
                        activePrompt: {
                            menuTitle: 'Select skill',
                            buttons: buttons
                        },
                        source: this
                    });
                }
            }
        });
    }
    performDocMagic(player: Player, skillName: string) {
        let bulletBonus = requireDude(requireContext(this.abilityContext).targets.getTarget('spellcaster')).getSkillRating(skillName);
        this.applyAbilityEffect(requireAbility(requireContext(this.abilityContext)), ability => ({
            match: requireDude(requireContext(this.abilityContext).targets.getTarget('receiver')),
            effect: [
                ability.effects.modifyBullets(Number(bulletBonus)),
                ability.effects.setMaxBullets(4)
            ]
        }));
        this.game.addMessage('{0} uses {1} to give {2} bonus {3} bullets and sets their maximum bullets to 4', player, this, requireDude(requireContext(this.abilityContext).targets.getTarget('receiver')), bulletBonus);
        return true;
    }
    isSpellcasterInLeaderPosse() {
        let leaderPosse = requireShootout(this.game).leaderPosse;
        if (leaderPosse) {
            let spellcasters = leaderPosse.getDudes(dude => dude.isSpellcaster());
            return spellcasters && spellcasters.length > 0;
        }
        //if there is no posse, we do not want penalty so return true
        return true;
    }
}
export = DocHolliday;
