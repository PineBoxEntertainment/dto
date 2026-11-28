import { requireCard } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { ScriptContext, DudeScriptContext } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
import GameActions = require('../../GameActions/index.js');
class OwlsInsight2 extends SpellCard {
    static code = '24204';
    declare private doneSelecting?: boolean;
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Owl\'s Insight',
            playType: 'cheatin resolution',
            cost: ability.costs.bootSelf(),
            difficulty: 5,
            onSuccess: (context) => {
                this.doneSelecting = false;
                this.owlAction(context);
                if (this.game.shootout) {
                    this.game.resolveGameAction(GameActions.decreaseCasualties({
                        player: context.player,
                        amount: 2
                    }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to suffer 2 less casualties', context.player, this);
                    });
                }
            }
        });
    }
    processSpellOrGoods(context: ScriptContext) {
        if (!this.doneSelecting) {
            this.game.promptForSelect(context.player, {
                activePromptTitle: 'Select goods or spell to attach',
                waitingPromptTitle: 'Waiting for opponent to select goods or spell',
                cardCondition: card => card.location === 'hand' && card.owner === context.player,
                cardType: ['goods', 'spell'],
                onSelect: (player, card) => {
                    const selectedCard = requireCard(card);
                    this.game.resolveStandardAbility(StandardActions.putIntoPlayWithReduction(1), player, selectedCard);
                    this.game.queueSimpleStep(() => {
                        this.owlAction(context);
                    });
                    return true;
                },
                onCancel: () => {
                    this.doneSelecting = true;
                    context.player.redrawToHandSize();
                },
                source: this
            });
        }
    }
    owlAction(context: ScriptContext) {
        const spellsAndGoodsNumber = context.player.hand.filter(card => ['spell', 'goods'].some(type => type === card.getType())).length;
        if (spellsAndGoodsNumber > 0 && !this.doneSelecting) {
            this.processSpellOrGoods(context);
        }
        else {
            context.player.redrawToHandSize();
        }
    }
}
export = OwlsInsight2;
