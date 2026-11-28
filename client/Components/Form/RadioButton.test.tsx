import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RadioButton from './RadioButton';

describe('RadioButton', () => {
    test('renders its accessible label and input name', () => {
        render(<RadioButton label='Casual' name='game-type' />);
        expect(screen.getByRole('radio', { name: 'Casual' })).toHaveAttribute('name', 'game-type');
    });

    test('checks the input when selected', () => {
        render(<RadioButton selected />);
        expect(screen.getByRole('radio')).toBeChecked();
    });

    test('leaves the input unchecked when not selected', () => {
        render(<RadioButton />);
        expect(screen.getByRole('radio')).not.toBeChecked();
    });

    test('calls the click handler once for a user click', async () => {
        const onClick = jest.fn();
        render(<RadioButton label='Casual' onClick={ onClick } />);
        await userEvent.setup().click(screen.getByRole('radio', { name: 'Casual' }));
        expect(onClick).toHaveBeenCalledTimes(1);
    });
});
