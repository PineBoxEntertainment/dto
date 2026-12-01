import EachPlayerCardSelector = require('./CardSelectors/EachPlayerCardSelector.js');
import ExactlyXCardSelector = require('./CardSelectors/ExactlyXCardSelector.js');
import MaxStatCardSelector = require('./CardSelectors/MaxStatCardSelector.js');
import SingleCardSelector = require('./CardSelectors/SingleCardSelector.js');
import UnlimitedCardSelector = require('./CardSelectors/UnlimitedCardSelector.js');
import UpToXCardSelector = require('./CardSelectors/UpToXCardSelector.js');
import BaseCardSelector = require('./CardSelectors/BaseCardSelector.js');
import type { SelectableCard, SelectionContext, SelectionState, SelectorProperties, DefaultedSelectorProperties } from './types/selectors.js';

class CardSelector {
    static for<Card extends SelectableCard = SelectableCard, Context extends SelectionState<Card> | undefined = SelectionContext<Card>>(
        properties: SelectorProperties<Card, Context> & { mode: 'eachPlayer' }
    ): EachPlayerCardSelector<Card, Context>;
    static for<Card extends SelectableCard = SelectableCard, Context extends SelectionState<Card> | undefined = SelectionContext<Card>>(
        properties: SelectorProperties<Card, Context> & { mode: 'maxStat' }
    ): MaxStatCardSelector<Card, Context>;
    static for<Card extends SelectableCard = SelectableCard, Context extends SelectionState<Card> | undefined = SelectionContext<Card>>(
        properties: SelectorProperties<Card, Context> & { mode: 'single' }
    ): SingleCardSelector<Card, Context>;
    static for<Card extends SelectableCard = SelectableCard, Context extends SelectionState<Card> | undefined = SelectionContext<Card>>(
        properties?: SelectorProperties<Card, Context>
    ): BaseCardSelector<Card, Context>;
    static for<Card extends SelectableCard = SelectableCard, Context extends SelectionState<Card> | undefined = SelectionContext<Card>>(
        properties: SelectorProperties<Card, Context> = {}
    ): BaseCardSelector<Card, Context> {
        const p = CardSelector.getDefaultedProperties(properties);
        switch(p.mode) {
            case 'eachPlayer': return new EachPlayerCardSelector(p);
            case 'exactly': return new ExactlyXCardSelector(p.numCards, p);
            case 'maxStat':
                // JavaScript callers still need validation at this boundary.
                if(typeof p.cardStat !== 'function' || typeof p.maxStat !== 'function') {
                    throw new Error('A maxStat selector requires cardStat and maxStat callbacks');
                }
                return new MaxStatCardSelector({ ...p, cardStat: p.cardStat, maxStat: p.maxStat });
            case 'single': return new SingleCardSelector(p);
            case 'unlimited': return new UnlimitedCardSelector(p);
            case 'upTo': return new UpToXCardSelector(p.numCards, p);
            default: throw new Error(`Unknown card selector mode of ${p.mode}`);
        }
    }

    static getDefaultedProperties<Card extends SelectableCard = SelectableCard, Context extends SelectionState<Card> | undefined = SelectionContext<Card>>(
        properties: SelectorProperties<Card, Context> = {}
    ): DefaultedSelectorProperties<Card, Context> {
        const p: DefaultedSelectorProperties<Card, Context> = Object.assign({
            numCards: 1,
            cardCondition: () => true,
            cardType: ['goods', 'spell', 'dude', 'deed', 'action', 'joker', 'outfit'],
            isCardEffect: true,
            gameAction: 'target',
            multiSelect: false,
            singleController: false,
            revealTargets: false
        }, properties);
        if(p.mode) {
            return p;
        }
        if(p.maxStat) {
            p.mode = 'maxStat';
        } else if(p.numCards === 1 && !p.multiSelect) {
            p.mode = 'single';
        } else if(p.numCards === 0) {
            p.mode = 'unlimited';
        } else {
            p.mode = 'upTo';
        }
        return p;
    }
}

export = CardSelector;
