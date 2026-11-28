import type Player = require('../../player.js');
import { requireContext, requireDude, type DudeScriptContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
class TheMayorsOffice extends DeedCard {
    static code = '04012';
    private abilityContext?: DudeScriptContext;
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'The Mayor\'s Office',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                cardCondition: {
                    location: 'play area',
                    condition: card => isDudeCard(card) && ((card.gamelocation === this.gamelocation || card.isAdjacent(this.gamelocation)))
                },
                cardType: 'dude',
                gameAction: { or: ['increaseInfluence', 'decreaseInfluence'] }
            },
            handler: context => {
                this.abilityContext = Object.assign(context, { target: requireDude(context.target) });
                this.game.promptWithMenu(context.player, this, {
                    activePrompt: {
                        menuTitle: 'Raise or lower the dude\'s influence?',
                        buttons: [
                            {
                                text: 'Raise by one',
                                method: 'raise',
                                disabled: !requireContext(this.abilityContext).target.allowGameAction('increaseInfluence', this.abilityContext)
                            },
                            {
                                text: 'Lower by one',
                                method: 'lower',
                                disabled: !requireContext(this.abilityContext).target.allowGameAction('decreaseInfluence', this.abilityContext)
                            }
                        ]
                    },
                    source: this
                });
            }
        });
    }
    raise(player: Player) {
        this.applyInfluenceEffects(player, 1);
        return true;
    }
    lower(player: Player) {
        this.applyInfluenceEffects(player, -1);
        return true;
    }
    applyInfluenceEffects(player: Player, amount: number) {
        let text = 'raise';
        if (amount < 0) {
            text = 'lower';
        }
        this.applyAbilityEffect(requireContext(requireContext(this.abilityContext).ability), ability => ({
            match: requireContext(this.abilityContext).target,
            effect: [
                ability.effects.modifyInfluence(amount)
            ]
        }));
        this.game.addMessage('{0} uses {1} to {2} {3}\'s influence by 1', player, this, text, requireContext(this.abilityContext).target);
    }
}
export = TheMayorsOffice;
