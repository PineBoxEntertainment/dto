import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { createAppStore } from '../../configureStore.base';
import DeckEditor from './DeckEditor';
import type { CardData } from '../../contracts/data';
jest.mock('react-redux-toastr', () => ({ reducer: jest.requireActual('react-redux-toastr/lib/reducer').default }));
jest.mock('../Form/Typeahead', () => ({ __esModule: true, default: () => null }));
jest.mock('./RestrictedListDropdown', () => ({ __esModule: true, default: () => null }));
const outfit: CardData = { code: '01002', title: 'Law Dogs', type: 'Outfit', type_code: 'outfit', wealth: 19 };
const dude: CardData = { code: 'one', title: 'A Dude', type: 'Dude', type_code: 'dude', pack_code: 'core', keywords: '', value: 'A' };

test('deck editing retains its saved ID, updates name, and aggregates duplicate imported card counts', () => {
    const store = createAppStore();
    store.dispatch({ type: 'RECEIVE_CARDS', response: { cards: { '01002': outfit, one: dude } } });
    store.dispatch({ type: 'RECEIVE_PACKS', response: { packs: [{ code: 'core', name: 'Core Set', available: '2014-01-01' }] } });
    const save = jest.fn();
    const deck = { _id: 'existing', name: 'Before', outfit, drawCards: [] };
    render(<Provider store={ store }><DeckEditor deck={ deck } onDeckSave={ save } /></Provider>);
    fireEvent.change(screen.getByLabelText('Deck Name'), { target: { value: 'After' } });
    fireEvent.change(screen.getByLabelText('Cards'), { target: { value: '1 A Dude (core)\n2 A Dude (core)' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Save' })[0]);
    expect(save.mock.calls[0][0]).toMatchObject({ _id: 'existing', name: 'After', drawCards: [{ card: dude, count: 3 }] });
    expect(deck.name).toBe('Before');
});
