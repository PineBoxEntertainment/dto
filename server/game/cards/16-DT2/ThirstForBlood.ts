import { requireContext, requireAbility, requireDude } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { ScriptContext, DudeScriptContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import ActionCard = require('../../actioncard.js');
import PhaseNames = require('../../Constants/PhaseNames.js');
import GameActions = require('../../GameActions/index.js');
class ThirstForBlood extends ActionCard {
    static code = '24254';
    declare private abilityContext?: DudeScriptContext;
    setupCardAbilities() {
        this.action({
            title: 'Shootout: Thirst for Blood',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose your dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    participating: true,
                    condition: card => isDudeCard(card) && (Number(card.influence) > 0)
                },
                cardType: ['dude'],
                gameAction: { or: ['setAsStud', 'increaseBullets', 'addBounty'] }
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.abilityContext = Object.assign(context, { target: requireDude(context.target) });
                this.game.promptWithMenu(context.player, this, {
                    activePrompt: {
                        menuTitle: `Choose effect for ${chosenTarget.title}`,
                        buttons: [
                            {
                                text: 'Make them a stud',
                                method: 'applyTfBEffects',
                                arg: 'makeStud',
                                disabled: !requireContext(this.abilityContext).target.allowGameAction('setAsStud', this.abilityContext)
                            },
                            {
                                text: 'Give them +2 bullets',
                                method: 'applyTfBEffects',
                                arg: 'giveBullets',
                                disabled: !requireContext(this.abilityContext).target.allowGameAction('increaseBullets', this.abilityContext)
                            },
                            {
                                text: 'Increase bounty to gain both',
                                method: 'applyTfBEffects',
                                arg: 'gainBoth',
                                disabled: !requireContext(this.abilityContext).target.allowGameAction('addBounty', this.abilityContext)
                            }
                        ]
                    },
                    source: this
                });
            }
        });
    }
    applyTfBEffects(player: Player, arg: string) {
        switch (arg) {
            case 'makeStud':
                this.applyAbilityEffect(requireAbility(requireContext(this.abilityContext)), ability => ({
                    match: requireContext(this.abilityContext).target,
                    effect: ability.effects.setAsStud()
                }));
                this.game.addMessage('{0} uses {1} to make {2} a stud', player, this, requireContext(this.abilityContext).target);
                break;
            case 'giveBullets':
                this.applyAbilityEffect(requireAbility(requireContext(this.abilityContext)), ability => ({
                    match: requireContext(this.abilityContext).target,
                    effect: ability.effects.modifyBullets(2)
                }));
                this.game.addMessage('{0} uses {1} to give {2} +2 bullets', player, this, requireContext(this.abilityContext).target);
                break;
            case 'gainBoth':
                this.game.resolveGameAction(GameActions.addBounty({
                    card: requireContext(this.abilityContext).target
                }), requireContext(this.abilityContext));
                this.applyAbilityEffect(requireAbility(requireContext(this.abilityContext)), ability => ({
                    match: requireContext(this.abilityContext).target,
                    effect: [
                        ability.effects.setAsStud(),
                        ability.effects.modifyBullets(2)
                    ]
                }));
                this.game.addMessage('{0} uses {1} and raises {2}\'s bounty to give them 2 bullets and make them a stud', player, this, requireContext(this.abilityContext).target);
                break;
            default:
                break;
        }
        this.untilEndOfPhase(requireAbility(requireContext(this.abilityContext)), ability => ({
            match: requireContext(this.abilityContext).target,
            effect: ability.effects.modifyInfluence(-1)
        }), PhaseNames.Sundown);
        this.game.addMessage('{0} reduces {1}\'s influence by 1 due to their {2}', player, requireContext(this.abilityContext).target, this);
        return true;
    }
}
export = ThirstForBlood;
