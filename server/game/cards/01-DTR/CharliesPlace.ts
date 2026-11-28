import type Player = require('../../player.js');
import type { DudeScriptContext } from '../../types/cardScripts.js';
import { requireContext, requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class CharliesPlace extends DeedCard {
    static code = '01063';
    declare abilityContext?: DudeScriptContext;
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Charlie\'s Place',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select dude to raise or lower bullets by 2',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: (card) => isDudeCard(card) && (card.locationCard === this)
                },
                cardType: ['dude'],
                gameAction: { or: ['increaseBullets', 'decreaseBullets'] }
            },
            handler: context => {
                this.abilityContext = Object.assign(context, { target: requireDude(context.target) });
                this.game.promptWithMenu(context.player, this, {
                    activePrompt: {
                        menuTitle: 'Raise or lower bullets (by 2)?',
                        buttons: [
                            {
                                text: 'Raise by 2',
                                method: 'raise',
                                disabled: !this.abilityContext.target.allowGameAction('increaseBullets', context)
                            },
                            {
                                text: 'Lower by 2',
                                method: 'lower',
                                disabled: !this.abilityContext.target.allowGameAction('decreaseBullets', context)
                            }
                        ]
                    },
                    source: this
                });
            }
        });
    }
    raise(player: Player) {
        this.applyBulletEffects(player, 2);
        return true;
    }
    lower(player: Player) {
        this.applyBulletEffects(player, -2);
        return true;
    }
    applyBulletEffects(player: Player, amount: number) {
        const stored = requireContext(this.abilityContext);
        let text = 'raise';
        if (amount < 0) {
            text = 'lower';
        }
        this.applyAbilityEffect(requireAbility(stored), ability => ({
            match: stored.target,
            effect: [
                ability.effects.modifyBullets(amount)
            ]
        }));
        this.game.addMessage('{0} uses {1} to {2} {3}\'s bullets by 2', player, this, text, stored.target);
    }
}
export = CharliesPlace;
