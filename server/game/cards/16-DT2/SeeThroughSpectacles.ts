import { requireContext, requireCard, requireAbility } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { ScriptContext, DudeScriptContext } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class SeeThroughSpectacles extends GoodsCard {
    static code = '24159';
    declare private cardContext?: ScriptContext;
    declare private cardToChange?: import("../../drawcard.js");
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Resolution: See-Through Spectacles',
            playType: ['resolution'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a card in draw hand',
                choosingPlayer: 'current',
                cardCondition: { location: 'draw hand', controller: 'current' },
                cardType: ['dude', 'deed', 'action', 'goods', 'spell']
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                const resolvedAbility = requireAbility(context);
                this.cardContext = context;
                if (chosenTarget.suit === 'Hearts') {
                    this.cardToChange = chosenTarget;
                    this.game.promptForValue(context.player, `Change value in ${chosenTarget.value} of ${chosenTarget.suit} to`, 'chooseValue', this, this, (player, value) => !player.drawHand.some(card => card !== chosenTarget && card.value === value));
                }
                else {
                    this.untilEndOfShootoutRound(resolvedAbility, ability => ({
                        match: chosenTarget,
                        effect: ability.effects.setSuit('Hearts', this.uuid)
                    }), 'draw hand');
                    this.game.addMessage('{0} uses {1} to change suit of {2} to Hearts', context.player, this, chosenTarget);
                    context.player.determineHandResult('changes hand to');
                }
            }
        });
    }
    chooseValue(player: Player, arg: number) {
        this.untilEndOfShootoutRound(requireAbility(requireContext(this.cardContext)), ability => ({
            match: requireCard(this.cardToChange),
            effect: ability.effects.setValue(arg)
        }), 'draw hand');
        this.game.addMessage('{0} uses {1} to change value of {2} to {3}', player, this, this.cardToChange, arg);
        player.determineHandResult('changes hand to');
        return true;
    }
}
export = SeeThroughSpectacles;
