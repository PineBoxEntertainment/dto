import {requireDude} from '../../types/cardScripts.js';
import {requireAbility} from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');

class AmazingGrace extends SpellCard {
    static code = '18033';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Amazing Grace',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            difficulty: 6,
            onSuccess: (context) => {
                const resolvedAbility = requireAbility(context);

                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireDude(this.parent),
                    effect: [
                        ability.effects.modifyInfluence(1),
                        ability.effects.cannotDecreaseInfluence('opponent', context =>
                            context.ability && context.ability.isCardAbility())
                    ]
                }));
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onDudeRejectedCallOut: event => event.callee === this.parent,
                        onRoundEnded: () => true
                    },
                    match: requireDude(this.parent),
                    effect: ability.effects.canRefuseWithoutGoingHomeBooted()
                }));
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this.game.getDudesInPlay(this.controller).filter(dude => dude !== this.parent),
                    effect: [
                        ability.effects.modifyDeedInfluence(1),
                        ability.effects.cannotDecreaseInfluence('opponent', context =>
                            context.ability && context.ability.isCardAbility())
                    ]
                }));
                this.game.addMessage('{0} uses {1} to give {2} +1 influence and +1 influence for controlling deeds to their other dudes',
                    context.player, this, this.parent);
            }
        });
    }
}

export = AmazingGrace;
