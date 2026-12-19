import type {CardCostAction, CardCostContext, CardCostPromptProperties, CostCard} from '../types/cardCosts.js';
import type {CardCondition, CardPredicate, SelectorCardType, SelectorGameAction} from '../types/selectors.js';
interface Titles {select?: string; selectMultiple?: (number: number) => string; selectAny?: string}
import CardMatcher = require('../CardMatcher.js');
import ParentCost = require('./ParentCost.js');
import SelectCardCost = require('./SelectCardCost.js');
import SelfCost = require('./SelfCost.js');
import SpecificCardCost = require('./SpecificCardCost.js');

class CostBuilder {
    action: CardCostAction;
    titles: Titles;
    constructor(action: CardCostAction, titles: Titles = {}) {
        this.action = action;
        this.titles = titles;
    }

    /**
     * Returns a cost that is applied to the card that activated the ability.
     */
    self<Context extends CardCostContext = CardCostContext>() {
        return new SelfCost<Context>(this.action);
    }

    /**
     * Returns a cost that is applied to the card returned by the cardFunc param.
     * @param {function} cardFunc Function that takes the ability context and return a card.
     */
    specific<Context extends CardCostContext = CardCostContext>(cardFunc: (context: Context) => CostCard) {
        return new SpecificCardCost<Context>(this.action, cardFunc);
    }

    /**
     * Returns a cost that asks the player to select a card matching the passed condition.
     * @param {function} conditionOrMatcher Either a function that takes a card and ability context and returns whether to allow the player to select it, or a properties hash to be used as a card matcher.
     */
    select<Context extends CardCostContext = CardCostContext>(conditionOrMatcher: CardCondition<CostCard, Context> = () => true, cardType?: SelectorCardType | SelectorCardType[] | null, gameAction?: SelectorGameAction<CostCard, Context>) {
        const props: CardCostPromptProperties<Context> = {
            activePromptTitle: this.titles.select,
            cardCondition: CardMatcher.createMatcher<CostCard, Context>(conditionOrMatcher),
            gameAction: gameAction
        };
        // cannot pass undefined "cardType" because it would prevent from it being set to default
        if(cardType) {
            props.cardType = cardType;
        }
        return new SelectCardCost<Context>(this.action, props);
    }

    /**
     * Returns a cost that asks the player to select an exact number of cards matching the passed condition.
     * @param {number} number The number of cards that must be selected.
     * @param {function} conditionOrMatcher Either a function that takes a card and ability context and returns whether to allow the player to select it, or a properties hash to be used as a card matcher.
     */
    selectMultiple<Context extends CardCostContext = CardCostContext>(number: number, conditionOrMatcher: CardCondition<CostCard, Context> = () => true) {
        return new SelectCardCost<Context>(this.action, {
            mode: 'exactly',
            numCards: number,
            activePromptTitle: this.multipleTitle(number),
            cardCondition: CardMatcher.createMatcher<CostCard, Context>(conditionOrMatcher)
        });
    }

    /**
     * Returns a cost that asks the player to select any number of cards matching the passed condition.
     * @param {function} condition Function that takes a card and ability context and returns whether to allow the player to select it.
     * @param {boolean} zeroAllowed Boolean denoting whether 0 is a valid amount of the cost to be paid.
     */
    selectAny<Context extends CardCostContext = CardCostContext>(condition: CardPredicate<CostCard, Context> = () => true, zeroAllowed = true) {
        return new SelectCardCost<Context>(this.action, {
            mode: 'unlimited',
            optional: zeroAllowed,
            activePromptTitle: this.titles.selectAny,
            cardCondition: condition
        });
    }

    /**
     * Returns a cost that is applied to the parent card that the activating card is attached to.
     */
    multipleTitle(number: number) {
        if(!this.titles.selectMultiple) {
            throw new TypeError('Cost builder has no multiple-selection title');
        }
        return this.titles.selectMultiple(number);
    }

    parent<Context extends CardCostContext = CardCostContext>() {
        return new ParentCost<Context>(this.action);
    }
}

export = CostBuilder;
