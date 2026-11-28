import type Player = require('../../player.js');
import type DrawCard = require('../../drawcard.js');
import { requireContext, type ScriptContext } from '../../types/cardScripts.js';
import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GoodsCard = require('../../goodscard.js');
class PairOfSixShooters extends GoodsCard {
    static code = '01081';
    private cardContext?: ScriptContext & {
        target: DrawCard;
    };
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Pair of Six-Shooters',
            playType: ['cheatin resolution'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose card in draw hand',
                cardCondition: { location: 'draw hand', controller: 'current' },
                cardType: ['dude', 'deed', 'goods', 'spell', 'action']
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.cardContext = Object.assign(context, { target: chosenTarget });
                this.game.promptForValue(context.player, `Change value in ${chosenTarget.value} of ${chosenTarget.suit} to`, 'chooseValue', this, this);
            }
        });
    }
    chooseValue(player: Player, arg: number) {
        const context = requireContext(this.cardContext);
        this.untilEndOfShootoutRound(context.ability, ability => ({
            match: context.target,
            effect: ability.effects.setValue(arg)
        }), 'draw hand');
        this.game.promptForSuit(player, `Change suit in ${context.target.value} of ${context.target.suit} to`, 'chooseSuit', this, this);
        return true;
    }
    chooseSuit(player: Player, arg: string) {
        const context = requireContext(this.cardContext);
        this.untilEndOfShootoutRound(context.ability, ability => ({
            match: context.target,
            effect: ability.effects.setSuit(arg, this.uuid)
        }), 'draw hand');
        this.game.addMessage('{0} uses {1} to change suit and value of {2} in draw hand to {3}of{4}', player, this, context.target, context.target.value, arg);
        player.determineHandResult('changes hand to');
        this.game.addMessage('{0}\'s new hand rank is {2}', player, this, player.getTotalRank());
        return true;
    }
}
export = PairOfSixShooters;
