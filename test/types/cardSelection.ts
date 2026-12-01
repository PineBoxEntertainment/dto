import Matcher = require('../../server/game/Matcher.js');
import CardMatcher = require('../../server/game/CardMatcher.js');
import CardSelector = require('../../server/game/CardSelector.js');
import type { SelectableCard, SelectionContext, CardMatchProperties } from '../../server/game/types/selectors.js';

interface Card extends SelectableCard {
    code: string;
    stat: number;
    parent?: Card;
}
interface Context extends SelectionContext<Card> {
    player: { id: string };
    source: Card;
    round: number;
}
type Assert<T extends true> = T;
type IsTyped<T> = 0 extends (1 & T) ? false : true;
export type SelectorCardsAreTyped = Assert<IsTyped<ReturnType<SelectionContext<Card>['game']['allCards']['filter']>[number]>>;
export type MatcherParentIsTyped = Assert<IsTyped<CardMatchProperties<Card, Context>['parent']>>;

export function verifyCardSelection(context: Context): void {
    const matcher = CardMatcher.createMatcher<Card, Context>({
        keyword: ['weapon', 'gadget'],
        controller: 'current',
        parent: context.source,
        condition: (card, ctx) => card.code === ctx.source.code && ctx.round > 0
    });
    const matched: boolean | null | undefined = matcher(context.source, context);
    const selector = CardSelector.for<Card, Context>({
        mode: 'single',
        cardCondition: (card, ctx) => card.stat >= ctx.source.stat,
        gameAction: (card, ctx) => card === ctx.source ? 'boot' : ['ace', 'moveDude']
    });
    const selected: Card | undefined = selector.formatSelectParam([context.source]);
    const eligible: Card[] = selector.getEligibleTargets(context);
    CardSelector.for<Card, Context>({ maxStat: () => context.round, cardStat: card => card.stat });
    const eachPlayer = CardSelector.for<Card, Context>({ mode: 'eachPlayer' });
    eachPlayer.hasEnoughSelected([context.source], 2);
    Matcher.anyValue<number>([1, 2], value => value > 0);
    void [selected, eligible, matched];

    // @ts-expect-error Keyword match values are strings, not flags.
    CardMatcher.createMatcher<Card, Context>({ keyword: true });
    // @ts-expect-error Boolean matcher flags retain their value type.
    CardMatcher.createMatcher<Card, Context>({ booted: 'yes' });
    // @ts-expect-error Parent matchers retain the actual card's parent type.
    CardMatcher.createMatcher<Card, Context>({ parent: 'card code' });
    // @ts-expect-error Matcher predicates retain card fields.
    CardMatcher.createMatcher<Card, Context>({ condition: card => card.nonexistent });
    // @ts-expect-error Matcher predicates retain context fields.
    CardMatcher.createMatcher<Card, Context>({ condition: (_card, ctx) => ctx.nonexistent });
    // @ts-expect-error Selector mode names are restricted to the supported factory modes.
    CardSelector.for<Card, Context>({ mode: 'constructor' });
    // @ts-expect-error Target card types use the known data types and special targets.
    CardSelector.for<Card, Context>({ cardType: 'misspelled' });
    // @ts-expect-error An explicit each-player selector needs the player count.
    eachPlayer.hasEnoughSelected([context.source]);
    // @ts-expect-error A stat-limited selector requires both callbacks.
    CardSelector.for<Card, Context>({ mode: 'maxStat', maxStat: () => 5 });
    // @ts-expect-error An inferred stat-limited selector also requires a card stat callback.
    CardSelector.for<Card, Context>({ maxStat: () => 5 });
    // @ts-expect-error Stat callbacks return numbers.
    CardSelector.for<Card, Context>({ maxStat: () => 5, cardStat: card => card.code });
    // @ts-expect-error Action callbacks return action names, not boolean decisions.
    CardSelector.for<Card, Context>({ gameAction: () => true });
    // @ts-expect-error Selections preserve card identity and shape.
    selector.canTarget('card code', context);
    // @ts-expect-error Eligible target arrays preserve their card element type.
    eligible.push('card code');
    // @ts-expect-error Single selection output is never an array.
    const selectedArray: Card[] = selector.formatSelectParam([context.source]);
    // @ts-expect-error Explicit matcher value types reject unrelated elements.
    Matcher.allValues<number>(['value'], value => value > 0);
    void selectedArray;
}
