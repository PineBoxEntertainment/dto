import { requireContext, requireAbility, requireCard, requireDude } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { ScriptContext, DudeScriptContext, ScriptReactionContext } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import PhaseNames = require('../../Constants/PhaseNames.js');
class OneEyedJacksAreWild extends ActionCard {
    static code = '25051';
    declare private cardContext?: ScriptContext & {
        target: import('../../drawcard.js');
    };
    setupCardAbilities() {
        this.action({
            title: 'One-eyed Jacks are Wild',
            playType: ['cheatin resolution'],
            target: {
                activePromptTitle: 'Choose card in draw hand',
                cardCondition: { location: 'draw hand', controller: 'current' },
                cardType: ['dude', 'deed', 'goods', 'spell', 'action']
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.cardContext = Object.assign(context, { target: requireCard(context.target) });
                this.game.promptForValue(context.player, `Change value in ${chosenTarget.value} of ${chosenTarget.suit} to`, 'chooseValue', this, this);
                if (this.game.currentPhase === PhaseNames.Gambling) {
                    context.player.drawCardsToHand(1, context);
                    this.game.addMessage('{0} uses {1} to draw a card', context.player, this);
                }
            }
        });
    }
    chooseValue(player: Player, arg: number) {
        this.untilEndOfShootoutRound(requireAbility(requireContext(this.cardContext)), ability => ({
            match: requireContext(this.cardContext).target,
            effect: ability.effects.setValue(arg)
        }), 'draw hand');
        this.game.promptForSuit(player, `Change suit in ${requireContext(this.cardContext).target.value} of ${requireContext(this.cardContext).target.suit} to`, 'chooseSuit', this, this);
        return true;
    }
    chooseSuit(player: Player, arg: string) {
        this.untilEndOfShootoutRound(requireAbility(requireContext(this.cardContext)), ability => ({
            match: requireContext(this.cardContext).target,
            effect: ability.effects.setSuit(arg, this.uuid)
        }), 'draw hand');
        this.game.addMessage('{0} uses {1} to change suit and value of {2} in draw hand to {3}of{4}', player, this, requireContext(this.cardContext).target, requireContext(this.cardContext).target.value, arg);
        player.determineHandResult('changes hand to');
        requireContext(player.getHandRank()).cheatin = false;
        this.game.addMessage('{0}\'s new hand is considered legal, and rank is {2}', player, this, player.getTotalRank());
        return true;
    }
}
export = OneEyedJacksAreWild;
