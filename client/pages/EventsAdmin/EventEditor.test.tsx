import { render, screen, fireEvent } from '@testing-library/react';
import EventEditor from './EventEditor';
import type { CardData } from '../../contracts/data';

jest.mock('../../Components/Form/Typeahead', () => ({ __esModule: true, default: () => null }));
const card: CardData = { code: 'one', title: 'A Dude', type: 'Dude', type_code: 'dude', pack_code: 'core' };
const packs = [{ code: 'core', name: 'Core Set', available: '2014-01-01' }];

test('event editing uses server card titles/pack codes and saves the current name without mutating incoming lists', () => {
    const onEventSave = jest.fn<void, [import('../../contracts/api').EventWrite]>();
    const event = { _id: 'event', name: 'Before', restricted: ['one'], banned: [] };
    Object.freeze(event.restricted);
    render(<EventEditor cards={ { one: card } } packs={ packs } event={ event } navigate={ jest.fn() } onEventSave={ onEventSave } />);
    expect(screen.getByDisplayValue('A Dude (core)')).toBeVisible();
    fireEvent.change(screen.getByLabelText('Event Name'), { target: { value: 'After' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onEventSave).toHaveBeenCalledWith({ _id: 'event', name: 'After', restricted: ['one'], banned: [] });
    expect(event.restricted).toEqual(['one']);
});

test('new events save card codes parsed from card titles instead of missing legacy fields', () => {
    const onEventSave = jest.fn<void, [import('../../contracts/api').EventWrite]>();
    const { container } = render(<EventEditor cards={ { one: card } } packs={ packs } navigate={ jest.fn() } onEventSave={ onEventSave } />);
    fireEvent.change(container.querySelector('textarea')!, { target: { value: 'A Dude (Core Set)' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onEventSave.mock.calls[0][0].restricted).toEqual(['one']);
});
