import { requireContext, requireDude, requireCard, requireAbility } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type DrawCard = require('../../drawcard.js');
import type { ScriptContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import GoodsCard = require('../../goodscard.js');
class DecimatorArray extends GoodsCard {
    static code = '19028';
    private cardContext?: ScriptContext;
    private cardToChange?: DrawCard;
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.traitReaction({
            when: {
                onGadgetInvented: event => event.gadget.equals(this) &&
                    this.controller.cardsInPlay.some(card => isDudeCard(card) && card.hasKeyword('mad scientist') && card.booted)
            },
            handler: context => {
                this.game.promptForSelect(context.player, {
                    activePromptTitle: 'Select a Mad Scientist to unboot',
                    waitingPromptTitle: 'Waiting for opponent to select card',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                        card.controller === this.controller &&
                        card.hasKeyword('mad scientist')),
                    cardType: 'dude',
                    onSelect: (player, card) => {
                        const selectedCard = requireDude(card);
                        this.game.resolveGameAction(GameActions.unbootCard({ card: selectedCard }), context).thenExecute(() => {
                            this.game.addMessage('{0} unboots {1} thanks to {2}', player, selectedCard, this);
                        });
                        return true;
                    }
                });
            }
        });
        this.whileAttached({
            condition: () => this.parent && this.parent.hasKeyword('mad scientist'),
            effect: [
                ability.effects.modifyUpkeep(-1),
                ability.effects.modifyValue(3)
            ]
        });
        this.persistentEffect({
            condition: () => this.parent && this.parent.hasKeyword('mad scientist'),
            match: this,
            effect: ability.effects.addKeyword('sidekick')
        });
        this.action({
            title: 'Decimator Array',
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
                    this.game.promptForValue(context.player, `Change value in ${chosenTarget.value} of ${chosenTarget.suit} to`, 'chooseValue', this, this);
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
            match: requireContext(this.cardToChange),
            effect: ability.effects.setValue(Number(arg))
        }), 'draw hand');
        this.game.addMessage('{0} uses {1} to change value of {2} to {3}', player, this, this.cardToChange, arg);
        player.determineHandResult('changes hand to');
        return true;
    }
}
export = DecimatorArray;
