import type { HiddenCard } from '../../contracts/game';
import { validLocation, validTargets } from './Droppable';
import { popupPosition, readPopupPosition } from './MovablePanel';
// Pure rules/position tests; real mouse/touch hooks run against the browser backend.
jest.mock('react-dnd', () => ({ useDrag: jest.fn(), useDrop: jest.fn() }));

const hidden: HiddenCard = { uuid: 'hidden', facedown: true, tokens: {} };
test('pile drag rules preserve allowed and rejected sources without needing hidden identity', () => {
    expect(validTargets['draw deck']).toContain('hand');
    expect(validTargets['draw hand']).not.toContain('draw deck');
    expect(validLocation(hidden, 'discard pile')).toBe(true);
    expect(validLocation({ ...hidden, type_code: 'dude', gamelocation: 'home' }, 'play area', { uuid: 'home' })).toBe(false);
    expect(validLocation({ ...hidden, type_code: 'dude' }, 'play area', {})).toBe(false);
    expect(validLocation({ ...hidden, type_code: 'deed' }, 'play area', {})).toBe(true);
});
test('popup positions remain inside viewport bounds and reject malformed saved coordinates', () => {
    expect(popupPosition(200, 200, -50, 0)).toMatchObject({ left: 0, top: 50 });
    expect(popupPosition(200, 200, 100000, 100000)).toMatchObject({ left: window.innerWidth - 200, top: window.innerHeight - 200 });
    localStorage.setItem('invalid-popup', '{');
    expect(readPopupPosition('invalid-popup')).toEqual({});
    localStorage.setItem('invalid-popup', '{"left":"oops","top":false}');
    expect(readPopupPosition('invalid-popup')).toEqual({});
    localStorage.removeItem('invalid-popup');
});
