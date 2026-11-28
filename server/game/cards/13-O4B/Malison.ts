import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class Malison extends SpellCard {
    static code = '21050';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Malison',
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
            difficulty: 9,
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                if (chosenTarget.isStud()) {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        condition: () => chosenTarget.isParticipating(),
                        match: player => player.equals?.(this.controller),
                        effect: ability.effects.modifyPosseStudBonus(1)
                    }));
                    this.game.addMessage('{0} uses {1} to give their posse +1 stud bonus', context.player, this);
                }
                else {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        condition: () => chosenTarget.isParticipating(),
                        match: player => player.equals?.(this.controller),
                        effect: ability.effects.modifyPosseDrawBonus(1)
                    }));
                    this.game.addMessage('{0} uses {1} to give their posse +1 draw bonus', context.player, this);
                }
                let eventHandler = () => {
                    if (this.parent) {
                        this.parent.modifyInfluence(1);
                        this.game.addMessage('{0} gains 1 influence on {1} thanks to {2}', this.controller, this.parent, this);
                    }
                };
                this.game.onceConditional('onCardDiscarded', {
                    until: 'onShootoutPhaseFinished',
                    condition: event => event.card.equals(chosenTarget)
                }, eventHandler);
                this.game.onceConditional('onCardAced', {
                    until: 'onShootoutPhaseFinished',
                    condition: event => event.card.equals(chosenTarget)
                }, eventHandler);
            },
        });
    }
}
export = Malison;
