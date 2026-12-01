import { lookupCardByName } from './DeckParser';
import type { CardData } from '../../contracts/data';
const card: CardData = { code: 'one', title: 'A Dude', type: 'Dude', type_code: 'dude', pack_code: 'core' };
const packs = [{ code: 'core', name: 'Core Set', available: '2014-01-01' }];
test.each([
    { cardTitle: 'A Dude (Core Set)' },
    { cardTitle: 'A Dude (core)' },
    { cardTitle: 'A Dude' },
    { cardTitle: '[url=http://example.test/card]A Dude[/url] [i](Core Set)[/i]', options: { bbCode: true } },
    { cardTitle: '[A Dude](http://example.test/card) _(Core Set)_', options: { markdown: true } }
])('lookup preserves supported plain/BBCode/Markdown titles: $cardTitle', details => {
    expect(lookupCardByName({ ...details, cards: [card], packs }).card).toBe(card);
});
test('lookup tolerates missing packs and unknown titles', () => {
    expect(lookupCardByName({ cardTitle: 'Unknown', cards: [card], packs: [] }).card).toBeUndefined();
    expect(lookupCardByName({ cardTitle: 'A Dude', cards: [{ ...card, code: 'two', pack_code: 'missing' }, card], packs }).card).toBe(card);
});
