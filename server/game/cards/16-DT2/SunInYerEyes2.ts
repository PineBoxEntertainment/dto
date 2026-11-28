import { requireContext, requireAbility, requireDude } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { ScriptContext, DudeScriptContext } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard');
class SunInYerEyes2 extends ActionCard {
    static code = '24221';
    declare private abilityContext?: DudeScriptContext;
    setupCardAbilities() {
        this.action({
            title: 'Sun in Yer Eyes',
            playType: 'shootout',
            target: {
                activePromptTitle: 'Select a dude who has sun in their eyes',
                cardCondition: {
                    location: 'play area',
                    participating: true,
                    controller: 'opponent'
                },
                cardType: 'dude'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.abilityContext = Object.assign(context, { target: requireDude(context.target) });
                const buttons = [
                    { text: 'Give -2 bullets', method: 'applySunInYerEyes', arg: 'minusBullets' },
                    { text: 'Set to Draw', method: 'applySunInYerEyes', arg: 'setAsDraw' }
                ];
                if (context.player.getSpendableGhostRock() >= 1) {
                    buttons.push({ text: 'Both effects', method: 'applySunInYerEyes', arg: 'both' });
                }
                this.game.promptWithMenu(context.player, this, {
                    activePrompt: {
                        menuTitle: `Select effect(s) for ${chosenTarget.title}`,
                        buttons
                    },
                    source: this
                });
            }
        });
    }
    applySunInYerEyes(player: Player, arg: string) {
        switch (arg) {
            case 'minusBullets':
                this.applyAbilityEffect(requireAbility(requireContext(this.abilityContext)), ability => ({
                    match: requireContext(this.abilityContext).target,
                    effect: ability.effects.modifyBullets(-2)
                }));
                this.game.addMessage('{0} uses {1} to give {2} -2 bullets', player, this, requireContext(this.abilityContext).target);
                break;
            case 'setAsDraw':
                this.applyAbilityEffect(requireAbility(requireContext(this.abilityContext)), ability => ({
                    match: requireContext(this.abilityContext).target,
                    effect: ability.effects.setAsDraw()
                }));
                this.game.addMessage('{0} uses {1} to make {2} a draw', player, this, requireContext(this.abilityContext).target);
                break;
            case 'both':
                player.spendGhostRock(1);
                this.applyAbilityEffect(requireAbility(requireContext(this.abilityContext)), ability => ({
                    match: requireContext(this.abilityContext).target,
                    effect: [
                        ability.effects.setAsDraw(),
                        ability.effects.modifyBullets(-2)
                    ]
                }));
                this.game.addMessage('{0} uses {1} and pays 1 GR to give {2} -2 bullets and make them a draw', player, this, requireContext(this.abilityContext).target);
                break;
            default:
                break;
        }
        return true;
    }
}
export = SunInYerEyes2;
