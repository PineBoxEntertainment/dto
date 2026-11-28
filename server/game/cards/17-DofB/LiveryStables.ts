import { requireContext, requireAbility, requireCard, requireDude } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { ScriptContext, DudeScriptContext, ScriptReactionContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class LiveryStables extends DeedCard {
    static code = '25031';
    declare private abilityContext?: DudeScriptContext;
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Give dude +/- 1 bullet',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select dude to modify bullets by 1',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    participating: true,
                    condition: card => isDudeCard(card) && (card.hasHorse())
                },
                cardType: ['dude'],
                gameAction: { or: ['increaseBullets', 'decreaseBullets'] }
            },
            handler: context => {
                this.abilityContext = Object.assign(context, { target: requireDude(context.target) });
                this.game.promptWithMenu(context.player, this, {
                    activePrompt: {
                        menuTitle: 'Raise or lower bullets (by 1)?',
                        buttons: [
                            {
                                text: 'Raise',
                                method: 'raise',
                                disabled: !requireContext(this.abilityContext).target.allowGameAction('increaseBullets', context)
                            },
                            {
                                text: 'Lower',
                                method: 'lower',
                                disabled: !requireContext(this.abilityContext).target.allowGameAction('decreaseBullets', context)
                            }
                        ]
                    },
                    source: this
                });
            }
        });
    }
    raise(player: Player) {
        this.applyBulletEffects(player, 1);
        return true;
    }
    lower(player: Player) {
        this.applyBulletEffects(player, -1);
        return true;
    }
    applyBulletEffects(player: Player, amount: number) {
        let text = 'raise';
        if (amount < 0) {
            text = 'lower';
        }
        this.applyAbilityEffect(requireAbility(requireContext(this.abilityContext)), ability => ({
            match: requireContext(this.abilityContext).target,
            effect: [
                ability.effects.modifyBullets(amount)
            ]
        }));
        this.game.addMessage('{0} uses {1} to {2} {3}\'s bullets by 1', player, this, text, requireContext(this.abilityContext).target);
    }
}
export = LiveryStables;
