import type Player = require('../../player.js');
import DrawCard = require('../../drawcard.js');
import { requireContext, requireAbility, type ScriptContext } from '../../types/cardScripts.js';
import { requireCard, requireCards } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
class CominUpRoses extends ActionCard {
    static code = '15017';
    private resolutionContext?: ScriptContext;
    private cheatinResContext?: ScriptContext | null;
    private cardsToChange?: DrawCard[];
    setupCardAbilities() {
        this.action({
            title: 'Resolution: Change suit',
            playType: ['resolution'],
            target: {
                activePromptTitle: 'Choose a card',
                cardCondition: {
                    condition: card => card instanceof DrawCard && card.location === 'draw hand' && card.controller === this.controller &&
                        this.controller.drawHand.every(drawHandCard => card === drawHandCard || card.value !== drawHandCard.value)
                },
                cardType: ['dude', 'deed', 'goods', 'spell', 'action']
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.resolutionContext = context;
                this.cardsToChange = [chosenTarget];
                this.game.promptForSuit(context.player, `Change suit in ${chosenTarget.value} of ${chosenTarget.suit} to`, 'chooseSuit', this, this);
            }
        });
        this.action({
            title: 'Cheatin\' Resolution: Change suit and value',
            playType: ['cheatin resolution'],
            target: {
                activePromptTitle: 'Choose up to 2 cards',
                cardCondition: {
                    location: 'draw hand'
                },
                cardType: ['dude', 'deed', 'goods', 'spell', 'action'],
                numCards: 2,
                multiSelect: true
            },
            message: context => this.game.addMessage('{0} has +2 hand rank until end of shootout while their hand contains a legal flush or straight', context.player),
            handler: context => {
                const chosenTarget = requireCards(context.target);
                this.cheatinResContext = context;
                this.cardsToChange = chosenTarget;
                chosenTarget.forEach(target => {
                    this.game.promptForValue(context.player, `Change value in ${target.value} of ${target.suit} to`, 'chooseValue', this, this, (player, value) => !player.drawHand.some(card => card !== target && card.value === value));
                });
            }
        });
    }
    chooseValue(player: Player, arg: number) {
        const context = requireContext(this.resolutionContext || this.cheatinResContext);
        let cardToChange = requireCard(requireContext(this.cardsToChange)[0]);
        this.untilEndOfShootoutRound(context.ability, ability => ({
            match: cardToChange,
            effect: ability.effects.setValue(arg)
        }), 'draw hand');
        this.game.promptForSuit(player, `Change suit in ${cardToChange.value} of ${cardToChange.suit} to`, 'chooseSuit', this, this);
        return true;
    }
    chooseSuit(player: Player, arg: string) {
        const context = requireContext(this.resolutionContext || this.cheatinResContext);
        let cardToChange = requireCard(requireContext(this.cardsToChange).shift());
        this.untilEndOfShootoutRound(context.ability, ability => ({
            match: cardToChange,
            effect: ability.effects.setSuit(arg, this.uuid)
        }), 'draw hand');
        if (this.cheatinResContext) {
            this.game.addMessage('{0} uses {1} to change suit and value of {2} in draw hand to {3}of{4}', player, this, cardToChange, cardToChange.value, arg);
        }
        else {
            this.game.addMessage('{0} uses {1} to change suit of {2} in draw hand to {3}', player, this, cardToChange, arg);
        }
        if (requireContext(this.cardsToChange).length === 0) {
            player.determineHandResult('changes hand to');
            if (this.cheatinResContext) {
                this.applyAbilityEffect(requireAbility(this.cheatinResContext), ability => ({
                    condition: () => [5, 6, 9].some(rank => rank === requireContext(player.getHandRank()).rank) && !player.isCheatin(),
                    match: player,
                    effect: ability.effects.modifyHandRankMod(2)
                }));
                this.game.addMessage('{0}\'s new hand rank is {2}', player, this, player.getTotalRank());
                this.cheatinResContext = null;
            }
        }
        return true;
    }
}
export = CominUpRoses;
