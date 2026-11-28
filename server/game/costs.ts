import type {CardCostContext, CostChoiceContext, CostCard, ResolvableCost, CardCostResolution, XCostContext} from './types/cardCosts.js';
import type {CardCondition, CardPredicate, SelectorGameAction} from './types/selectors.js';
import type {PlayingType} from './types/reducers.js';
import type {PaymentContext, PaymentCost, CostAmount, PaymentPlayer} from './types/paymentCosts.js';
import ChooseCost = require('./costs/choosecost.js');
import CostBuilders = require('./costs/CostBuilders.js');
import BootCost = require('./costs/BootCost.js');
import XValuePrompt = require('./costs/XValuePrompt.js');
import SelfCost = require('./costs/SelfCost.js');
import UnbootCost = require('./costs/UnbootCost.js');
import DiscardFromDeckCost = require('./costs/DiscardFromDeckCost');
import PlayingTypes = require('./Constants/PlayingTypes.js');

const Costs = {
    /**
     * Cost that allows the player to choose between multiple costs. The
     * `choices` object should have string keys representing the button text
     * that will be used to prompt the player, with the values being the cost
     * associated with that choice.
     */
    choose: function<Context extends CostChoiceContext = CostChoiceContext>(choices: Record<string, ResolvableCost<Context>>) {
        return new ChooseCost(choices);
    },
    /**
     * Cost that will boot the card that initiated the ability.
     */
    bootSelf: function<Context extends CardCostContext = CardCostContext>() {
        const action = new BootCost();
        const unpayAction = new UnbootCost();
        return new SelfCost<NoInfer<Context>>(action, unpayAction);
    },
    /**
     * Cost that will boot the parent card the current card is attached to.
     */
    bootParent: <Context extends CardCostContext = CardCostContext>() => CostBuilders.boot.parent<NoInfer<Context>>(),
    /**
     * Cost that boots a specific card passed into the function
     */
    bootSpecific: <Context extends CardCostContext = CardCostContext>(cardFunc: (context: Context) => CostCard) => CostBuilders.boot.specific<NoInfer<Context>>(cardFunc),
    /**
     * Cost that requires booting a card that matches the passed condition
     * predicate function.
     */
    boot: <Context extends CardCostContext = CardCostContext>(condition: CardCondition<CostCard, Context>, gameAction?: SelectorGameAction<CostCard, Context>) => CostBuilders.boot.select<NoInfer<Context>>(condition, null, gameAction),
    /**
     * Cost that requires booting a certain number of cards that match the
     * passed condition predicate function.
     */
    bootMultiple: <Context extends CardCostContext = CardCostContext>(amount: number, condition: CardCondition<CostCard, Context>) => CostBuilders.boot.selectMultiple<NoInfer<Context>>(amount, condition),
    /**
     * Cost that requires booting a card that will lead a job and matches the passed condition
     * predicate function.
     */
    bootLeader: <Context extends CardCostContext = CardCostContext>(condition: CardCondition<CostCard, Context> = () => true) => CostBuilders.bootLeader.select<NoInfer<Context>>(condition, 'dude'),
    /**
     * Cost that requires booting any number of cards that match the
     * passed condition predicate function.
     */
    bootAny: <Context extends CardCostContext = CardCostContext>(condition: CardPredicate<CostCard, Context>, zeroAllowed?: boolean) => CostBuilders.boot.selectAny<NoInfer<Context>>(condition, zeroAllowed),
    /**
     * Cost that will ace the card that initiated the ability.
     */
    aceSelf: <Context extends CardCostContext = CardCostContext>() => CostBuilders.ace.self<NoInfer<Context>>(),
    /**
     * Cost that will ace the parent card the current card is attached to.
     */
    aceParent: <Context extends CardCostContext = CardCostContext>() => CostBuilders.ace.parent<NoInfer<Context>>(),
    /**
     * Cost that requires acing a card that matches the passed condition
     * predicate function.
     */
    ace: <Context extends CardCostContext = CardCostContext>(condition: CardCondition<CostCard, Context> = () => true) => CostBuilders.ace.select<NoInfer<Context>>(condition),
    /**
     * Cost that will put into play the card that initiated the ability.
     */
    putSelfIntoPlay: <Context extends CardCostContext = CardCostContext>() => CostBuilders.putIntoPlay.self<NoInfer<Context>>(),
    /**
     * Cost that will remove from game the card that initiated the ability.
     */
    removeSelfFromGame: <Context extends CardCostContext = CardCostContext>() => CostBuilders.removeFromGame.self<NoInfer<Context>>(),
    /**
     * Cost that requires you return a card matching the condition to the
     * player's hand.
     */
    returnToHand: <Context extends CardCostContext = CardCostContext>(condition: CardCondition<CostCard, Context> = () => true) => CostBuilders.returnToHand.select<NoInfer<Context>>(condition),
    /**
     * Cost that will return to hand the card that initiated the ability.
     */
    returnSelfToHand: <Context extends CardCostContext = CardCostContext>() => CostBuilders.returnToHand.self<NoInfer<Context>>(),
    /**
     * Cost that will place in the dead pile from hand the card that initiated the ability.
     */
    placeSelfInDeadPileFromHand: <Context extends CardCostContext = CardCostContext>() => CostBuilders.placeInDeadPileFromHand.self<NoInfer<Context>>(),
    /**
     * Cost that reveals a specific card passed into the function
     */
    revealSpecific: <Context extends CardCostContext = CardCostContext>(cardFunc: (context: Context) => CostCard) => CostBuilders.reveal.specific<NoInfer<Context>>(cardFunc),
    /**
     * Cost that requires revealing a certain number of cards in hand that match
     * the passed condition predicate function.
     */
    revealCards: <Context extends CardCostContext = CardCostContext>(number: number, condition: CardCondition<CostCard, Context>) => CostBuilders.reveal.selectMultiple<NoInfer<Context>>(number, condition),
    /**
     * Cost that will unboot the card that initiated the ability.
     */
    unbootSelf: <Context extends CardCostContext = CardCostContext>() => CostBuilders.unboot.self<NoInfer<Context>>(),
    /**
     * Cost that will unboot the parent card the current card is attached to.
     */
    unbootParent: <Context extends CardCostContext = CardCostContext>() => CostBuilders.unboot.parent<NoInfer<Context>>(),
    /**
     * Cost that requires unbooting a card that matches the passed condition
     * predicate function.
     */
    unboot: <Context extends CardCostContext = CardCostContext>(condition: CardCondition<CostCard, Context> = () => true) => CostBuilders.unboot.select<NoInfer<Context>>(condition),
    /**
     * This cost will not boot the Kung Fu dude as it is selected later when targets are
     * selected. It just makes sure there are available unbooted KF dudes and updates
     * context so the KF dudes is booted once they are selected.
     */
    bootKfDude: function<Context extends PaymentContext = PaymentContext>(): PaymentCost<Context> {
        return {
            canPay: function(context) {
                if(context.kfDude) {
                    return !context.kfDude.booted;
                }
                const kfDudes = context.game.getAvailableKfDudes(context, true);
                return kfDudes && kfDudes.length > 0;
            },
            pay: function(context) {
                context.costs.bootKfDude = true;
            }
        };
    },
    /**
     * Cost that will place the played event card in the player's discard pile.
     */
    expendAction: function<Context extends PaymentContext = PaymentContext>(): PaymentCost<Context> {
        return {
            name: 'expendAction',
            canPay: function(context) {
                return context.player.isCardInPlayableLocation(context.source, context.comboNumber ? PlayingTypes.Combo : PlayingTypes.Play) &&
                    context.player.canPlay(context.source);
            },
            pay: function(context) {
                // Events become in a "state of being played" while they resolve
                // and are not placed in discard until after resolution / cancel
                // of their effects.
                context.originalLocation = context.source.location;
                context.source.controller.moveCard(context.source, 'being played');
            },
            unpay: function(context) {
                context.source.controller.moveCard(context.source, context.originalLocation, { raiseEvents: false });
                context.source.resetAbilities();
            }
        };
    },
    pull: function<Context extends PaymentContext = PaymentContext>(): PaymentCost<Context> {
        return {
            canPay: function() {
                return true;
            },
            pay: function(context) {
                context.player.pull((pulledCard, pulledValue, pulledSuit) =>
                    context.pull = { pulledCard, pulledValue, pulledSuit }, true);
            }
        };
    },
    /**
     * Cost that requires discarding from hand the card that initiated the ability.
     */
    discardSelfFromHand: <Context extends CardCostContext = CardCostContext>() => CostBuilders.discardFromHand.self<NoInfer<Context>>(),
    /**
     * Cost that requires discarding a card from hand matching the passed
     * condition predicate function.
     */
    discardFromHand: <Context extends CardCostContext = CardCostContext>(condition: CardCondition<CostCard, Context> = () => true) => CostBuilders.discardFromHand.select<NoInfer<Context>>(condition),
    /**
     * Cost that requires discarding multiple cards from hand matching the passed
     * condition predicate function.
     */
    discardMultipleFromHand: <Context extends CardCostContext = CardCostContext>(number: number, condition: CardCondition<CostCard, Context> = () => true) => CostBuilders.discardFromHand.selectMultiple<NoInfer<Context>>(number, condition),
    /**
     * Cost that requires discarding the top card from the draw deck.
     */
    discardFromDeck: () => new DiscardFromDeckCost(),
    /**
     * Cost that requires discarding a card from play matching the passed
     * condition predicate function.
     */
    discardFromPlay: <Context extends CardCostContext = CardCostContext>(condition: CardCondition<CostCard, Context> = () => true) => CostBuilders.discardFromPlay.select<NoInfer<Context>>(condition),
    /**
     * Cost that will discard the card that initiated the ability.
     */
    discardSelf: <Context extends CardCostContext = CardCostContext>() => CostBuilders.discardFromPlay.self<NoInfer<Context>>(),
    /**
     * Cost that requires raising bounty on a card that matches the passed condition
     * predicate function.
     */
    raiseBounty: <Context extends CardCostContext = CardCostContext>(condition: CardCondition<CostCard, Context>, gameAction?: SelectorGameAction<CostCard, Context>) => CostBuilders.raiseBounty.select<NoInfer<Context>>(condition, 'dude', gameAction),
    /**
     * Cost that will raise bounty on the card that initiated the ability.
     */
    raiseBountySelf: <Context extends CardCostContext = CardCostContext>() => CostBuilders.raiseBounty.self<NoInfer<Context>>(),
    /**
     * Cost that will pay the reduceable gold cost associated with an event card
     * and place it in discard.
     */
    playAction: function<Context extends PaymentContext = PaymentContext>(): PaymentCost<Context>[] {
        return [
            Costs.payReduceableGRCost<Context>(PlayingTypes.Play, true),
            Costs.expendAction<Context>()
        ];
    },
    /**
     * Cost that will discard a fixed amount of a passed type token from the current card.
     */
    discardTokenFromSelf: <Context extends CardCostContext = CardCostContext>(type: string, amount?: number) => CostBuilders.discardToken(type, amount).self<NoInfer<Context>>(),
    /**
     * Cost that will pay the printed ghostrock cost on the card minus any active
     * reducer effects the play has activated. Upon playing the card, all
     * matching reducer effects will expire, if applicable.
     */
    payReduceableGRCost: function<Context extends PaymentContext = PaymentContext>(playingType?: PlayingType, addCostMessage = false): PaymentCost<Context> {
        return {
            canPay: function(context) {
                if(context.cardToUpgrade) {
                    return true;
                }
                const reducedCost = context.player.getReducedCost(playingType, context.source, context);
                return context.player.getSpendableGhostRock({ playingType: playingType, context: context }) >= reducedCost;
            },
            pay: function(context) {
                if(context.cardToUpgrade) {
                    return;
                }
                context.usedGRSources = context.usedGRSources || {};
                context.usedReducers = context.usedReducers || {};
                context.costs.ghostrock = context.player.getReducedCost(playingType, context.source, context);
                context.game.spendGhostRock({
                    amount: context.costs.ghostrock,
                    player: context.player,
                    playingType: playingType,
                    context: context
                }, grSources => {
                    (context.usedGRSources ||= {})[context.source.uuid] = grSources;
                });
                const reduction = context.costs.ghostrock - Number(context.source.cost);
                if(addCostMessage && (reduction || context.source.cost)) {
                    let redText = '';
                    if(reduction) {
                        redText = reduction < 0 ? `(reduced by ${reduction})` : `(increased by ${reduction})`;
                    }
                    context.game.addMessage('{0} pays {1} GR to {2} {3} {4}',
                        context.player, context.costs.ghostrock, playingType, context.source, redText);
                }
                context.usedReducers[context.source.uuid] = context.player.markUsedReducers(playingType, context.source, context);
            },
            unpay: function(context) {
                requirePaidReducers(context).forEach(reducer => {
                    if(reducer.isExpired()) {
                        context.player.addCostReducer(reducer);
                        reducer.registerEvents();
                    }
                    reducer.markUnused();
                });
                if(context.usedGRSources?.[context.source.uuid]) {
                    context.usedGRSources[context.source.uuid].forEach(grSource =>
                        grSource.source.modifyGhostRock(grSource.amount));
                    delete context.usedGRSources[context.source.uuid];
                }
                if(context.usedReducers) {
                    delete context.usedReducers[context.source.uuid];
                };
            }
        };
    },
    /**
     * Cost in which the player must pay a fixed, non-reduceable amount of ghost rock.
     * @param {number | Function} amountOrFunc - amount of ghost rock that must be paid
     * @param {boolean} toOpponent - Ghost rock should be paid to opponent instead of bank
     * @param {number | Function} minAmount - minimum amount that will be required to pay this cost
     */
    payGhostRock: function<Context extends PaymentContext = PaymentContext>(amountOrFunc: CostAmount<Context>, toOpponent = false, minAmount?: CostAmount<Context> | null): PaymentCost<Context> {
        return {
            canPay: function(context) {
                let amount = typeof(minAmount) === 'function' ? minAmount(context) : minAmount;
                if(amount === null || amount === undefined) {
                    amount = typeof(amountOrFunc) === 'function' ? amountOrFunc(context) : amountOrFunc;
                }
                if(isNaN(amount)) {
                    return false;
                }
                return context.player.getSpendableGhostRock({
                    player: context.player,
                    playingType: PlayingTypes.Ability,
                    source: context.source,
                    context: context
                }) >= amount;
            },
            pay: function(context) {
                context.usedGRSources = context.usedGRSources || {};
                const amount = typeof(amountOrFunc) === 'function' ? amountOrFunc(context) : amountOrFunc;
                context.grCost = amount;
                if(toOpponent) {
                    context.game.transferGhostRock({
                        from: context.player,
                        to: requirePaymentOpponent(context),
                        amount: amount
                    });
                } else {
                    context.game.spendGhostRock({
                        amount: amount,
                        player: context.player,
                        source: context.source,
                        context: context
                    }, grSources => {
                        (context.usedGRSources ||= {})[context.source.uuid] = grSources;
                    });
                }
            },
            unpay: function(context) {
                if(toOpponent) {
                    context.game.transferGhostRock({
                        from: requirePaymentOpponent(context),
                        to: context.player,
                        amount: Number(context.grCost)
                    });
                } else {
                    if(context.usedGRSources?.[context.source.uuid]) {
                        context.usedGRSources[context.source.uuid].forEach(grSource =>
                            grSource.source.modifyGhostRock(grSource.amount));
                        delete context.usedGRSources[context.source.uuid];
                    }
                }
            }
        };
    },
    /**
     * Reducable cost where the player gets prompted to pay from a passed minimum up to the lesser of two values:
     * the passed maximum and either the player's or his opponent's ghostrock.
     * Used by Flame-Thrower.
     */
    payXGhostRock: function<Context extends PaymentContext & XCostContext = PaymentContext & XCostContext>(minFunc: (context: Context) => number, maxFunc: (context: Context) => number, playingType: PlayingType = PlayingTypes.Play, opponentFunc?: (context: Context) => PaymentPlayer | null | undefined): PaymentCost<Context> {
        return {
            canPay: function(context) {
                const reduction = context.player.getCostReduction(playingType, context.source, context);
                const opponentObj = opponentFunc && opponentFunc(context);

                if(!opponentObj) {
                    return context.player.getSpendableGhostRock({ playingType: playingType, context: context }) >= (minFunc(context) - reduction);
                }
                return opponentObj.getSpendableGhostRock({ playingType: playingType, context: context }) >= (minFunc(context) - reduction);
            },
            resolve: function(context, result: CardCostResolution = { resolved: false }) {
                const reduction = context.player.getCostReduction(playingType, context.source, context);
                const opponentObj = opponentFunc && opponentFunc(context);
                const player = opponentObj || context.player;
                const ghostrock = player.getSpendableGhostRock({ playingType: playingType, context: context });
                const max = Math.min(maxFunc(context), ghostrock + reduction);

                context.game.queueStep(new XValuePrompt(minFunc(context), max, context, reduction, 'Select GR payment'));

                result.value = true;
                result.resolved = true;
                return result;
            },
            pay: function(context) {
                const opponentObj = opponentFunc && opponentFunc(context);
                const player = opponentObj || context.player;
                context.game.spendGhostRock({
                    player: player,
                    amount: Number(context.grCost),
                    playingType: playingType,
                    context: context
                });
                context.player.markUsedReducers(playingType, context.source, context);
            }
        };
    }
};

function requirePaidReducers(context: PaymentContext) {
    const reducers = context.usedReducers?.[context.source.uuid];
    if(!reducers) {
        throw new TypeError('Cannot refund reducers before the cost is paid');
    }
    return reducers;
}
function requirePaymentOpponent(context: PaymentContext) {
    const opponent = context.player.getOpponent();
    if(!('ghostrock' in opponent)) {
        throw new TypeError('Opponent payment requires an active opponent');
    }
    return opponent;
}
export = Costs;
