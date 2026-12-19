import { requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class ShieldOfFaith extends SpellCard {
    static code = '06018';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Shield of Faith',
            playType: 'shootout',
            cost: ability.costs.bootSelf(),
            difficulty: 7,
            onSuccess: (context) => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    condition: () => true,
                    match: card => isDudeCard(card) && card.isParticipating(),
                    effect: [
                        ability.effects.cannotBeAced('any', context => this.abilityProtectCondition(context)),
                        ability.effects.cannotBeDiscarded('any', context => this.abilityProtectCondition(context))
                    ]
                }));
                this.game.addMessage('{0} uses {1} to prevent Dudes to be aced or discarded during this shootout, ' +
                    'except as a casualty for losing the round or due to their owner\'s card abilities or traits', context.player, this, context.target);
                this.game.resolveGameAction(GameActions.decreaseCasualties({
                    player: context.player,
                    amount: 1
                }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to reduce their casualties this round by 1', context.player, this);
                });
            }
        });
    }
    abilityProtectCondition(context: unknown) {
        if(!context || typeof context !== 'object') {
            return false;
        }
        const candidate = Reflect.get(context, 'card');
        if(!isDudeCard(candidate)) {
            return false;
        }
        const player = Reflect.get(context, 'player'), isCasualty = Reflect.get(context, 'isCasualty'), shootout: unknown = Reflect.get(context, 'shootout');
        if(!isCasualty && player !== candidate.controller) {
            return true;
        }
        if(shootout == null) {
            return shootout;
        }
        return typeof shootout === 'object' && Reflect.get(shootout, 'loser') !== candidate.controller;
    }
}
export = ShieldOfFaith;
