import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import RestrictedListDropdown from './RestrictedListDropdown';
import type { RestrictedList } from '../../contracts/data';

const first: RestrictedList = { _id: 'first', name: 'First' };
const second: RestrictedList = { _id: 'second', name: 'Second' };

test('late restricted lists select an available default and track external changes without rendering effects', () => {
    const update = jest.fn();
    const { rerender } = render(<RestrictedListDropdown setCurrentRestrictedList={ update } />);
    expect(update).not.toHaveBeenCalled();
    rerender(<RestrictedListDropdown restrictedLists={ [first, second] } setCurrentRestrictedList={ update } />);
    expect(update).toHaveBeenCalledWith(first);
    update.mockClear();
    rerender(<RestrictedListDropdown restrictedLists={ [first, second] } currentRestrictedList={ second } setCurrentRestrictedList={ update } />);
    expect(screen.getByLabelText('Restricted List:')).toHaveValue('Second');
    expect(update).not.toHaveBeenCalled();
});

test('event selection retains its displayed name while resolving the default validation rules', () => {
    const event: RestrictedList = { _id: 'event', name: 'Event', useDefaultRestrictedList: true, defaultRestrictedList: 'First' };
    const lists = [first, event];
    const update = jest.fn();
    const { rerender } = render(<RestrictedListDropdown restrictedLists={ lists } currentRestrictedList={ first } setCurrentRestrictedList={ update } />);
    fireEvent.change(screen.getByLabelText('Restricted List:'), { target: { value: 'Event' } });
    expect(update).toHaveBeenCalledWith(first);
    rerender(<RestrictedListDropdown restrictedLists={ [...lists] } currentRestrictedList={ { ...first } } setCurrentRestrictedList={ update } />);
    expect(screen.getByLabelText('Restricted List:')).toHaveValue('Event');
    expect(update).toHaveBeenCalledTimes(1);
});
