import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class BoltsODoom extends SpellCard {
    static code = '22044';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Shootout: Bolts o\' Doom',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    participating: true
                },
                cardType: ['dude']
            },
            difficulty: 7,
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                if (Number(requireDude(this.parent).influence) > 0) {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: chosenTarget,
                        effect: ability.effects.modifyBullets(-Number(requireDude(this.parent).influence))
                    }));
                }
                if (chosenTarget.bullets === 0) {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: requireDude(this.parent),
                        effect: ability.effects.modifyBullets(1)
                    }));
                }
            },
        });
    }
}
export = BoltsODoom;
