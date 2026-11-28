import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class CorporealTwist extends SpellCard {
    static code = '03017';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Corporeal Twist',
            playType: 'shootout',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude']
            },
            difficulty: 4,
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                const attachedDude = requireDude(this.parent);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.modifyBullets(-1),
                        ability.effects.modifyValue(-2)
                    ]
                }));
                let eventHandler = () => {
                    if (attachedDude) {
                        attachedDude.modifyControl(1);
                        this.game.addMessage('{0} gains CP on {1} thanks to {2}', this.controller, attachedDude, this);
                    }
                };
                this.game.onceConditional('onCardDiscarded', {
                    until: 'onShootoutPhaseFinished',
                    condition: event => event.card === chosenTarget
                }, eventHandler);
                this.game.onceConditional('onCardAced', {
                    until: 'onShootoutPhaseFinished',
                    condition: event => event.card === chosenTarget
                }, eventHandler);
                this.game.addMessage('{0} uses {1} on {2}, who gets -1 bullets and -2 value', context.player, this, chosenTarget);
            },
        });
    }
}
export = CorporealTwist;
