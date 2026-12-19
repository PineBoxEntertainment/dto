import { isVisibleCard } from './game';
import type { CardView, HiddenCard, VisibleCard } from './game';

test('a visible face-down card retains owner identity without identifying hidden cards', () => {
    const hidden: HiddenCard = { uuid: 'hidden', tokens: {}, facedown: true };
    const own: VisibleCard = { uuid: 'own', tokens: {}, facedown: true, code: '01003', title: 'Dude', type_code: 'dude' };
    const cards: CardView[] = [hidden, own];
    expect(cards.filter(isVisibleCard).map(card => card.code)).toEqual(['01003']);
    expect(hidden).not.toHaveProperty('code');
    expect(hidden).not.toHaveProperty('title');
});
