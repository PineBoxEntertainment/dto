import { requireAbility, requireDude } from '../../types/cardScripts.js';
import type { ScriptContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class ElksProtection extends SpellCard {
    static code = '23046';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.attachmentRestriction({ type: 'deed' });
        this.spellAction({
            title: 'Noon: Elk\'s Protection',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => isDudeCard(card) && (!card.hasWeapon())
                },
                cardType: ['dude']
            },
            difficulty: 8,
            onSuccess: (context) => {
                this.applyElksEffect(context);
            },
        });
        this.spellAction({
            title: 'Shootout: Elk\'s Protection',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    participating: true,
                    condition: card => isDudeCard(card) && (!card.hasWeapon())
                },
                cardType: ['dude']
            },
            difficulty: 8,
            onSuccess: (context) => {
                this.applyElksEffect(context);
            },
        });
    }
    applyElksEffect(context: ScriptContext) {
        const prodValue = this.locationCard ? this.locationCard.getPrintedStat('production') : 0;
        if (prodValue) {
            this.applyAbilityEffect(requireAbility(context), ability => ({
                match: requireDude(context.target),
                effect: ability.effects.modifyBullets(Number(prodValue))
            }));
            this.game.addMessage('{0} uses {1} to give {2} {3} bullets', context.player, this, context.target, prodValue);
        }
        else {
            this.game.addMessage('{0} uses {1}, but {2} does not receive any bullets', context.player, this, context.target);
        }
    }
}
export = ElksProtection;
