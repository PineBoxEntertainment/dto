import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RadioGroup from './RadioGroup';

const buttons = [{ value: 'casual', label: 'Casual' }, { value: 'competitive', label: 'Competitive' }];

describe('RadioGroup', () => {
    test('renders an empty group without crashing', () => {
        const { container } = render(<RadioGroup buttons={ [] } />);
        expect(container.firstChild).toBeEmptyDOMElement();
    });

    test('renders no radio inputs for an empty group', () => {
        render(<RadioGroup buttons={ [] } />);
        expect(screen.queryAllByRole('radio')).toHaveLength(0);
    });

    test('renders a single option with its label', () => {
        render(<RadioGroup buttons={ [buttons[0]] } />);
        expect(screen.getByRole('radio', { name: 'Casual' })).toBeInTheDocument();
    });

    test('allows clicking without a selection callback', async () => {
        render(<RadioGroup buttons={ [buttons[0]] } />);
        await userEvent.setup().click(screen.getByRole('radio', { name: 'Casual' }));
        expect(screen.getByRole('radio', { name: 'Casual' })).toBeChecked();
    });

    test('reports the selected option value', async () => {
        const onValueSelected = jest.fn();
        render(<RadioGroup buttons={ buttons } onValueSelected={ onValueSelected } />);
        await userEvent.setup().click(screen.getByRole('radio', { name: 'Competitive' }));
        expect(onValueSelected).toHaveBeenCalledWith('competitive');
        expect(onValueSelected).toHaveBeenCalledTimes(1);
    });

    test('checks a clicked option', async () => {
        render(<RadioGroup buttons={ buttons } />);
        await userEvent.setup().click(screen.getByRole('radio', { name: 'Casual' }));
        expect(screen.getByRole('radio', { name: 'Casual' })).toBeChecked();
    });

    test('keeps an option selected after a second click', async () => {
        render(<RadioGroup buttons={ buttons } />);
        const user = userEvent.setup();
        const option = screen.getByRole('radio', { name: 'Casual' });
        await user.click(option);
        await user.click(option);
        expect(option).toBeChecked();
    });

    test('renders every option, including one without a label', () => {
        render(<RadioGroup buttons={ [...buttons, { value: 'other' }] } />);
        expect(screen.getAllByRole('radio')).toHaveLength(3);
    });

    test('starts with no selected option', () => {
        render(<RadioGroup buttons={ buttons } />);
        expect(screen.getAllByRole<HTMLInputElement>('radio').every(option => !option.checked)).toBe(true);
    });

    test('switches selection without leaving the first option checked', async () => {
        render(<RadioGroup buttons={ buttons } />);
        const user = userEvent.setup();
        await user.click(screen.getByRole('radio', { name: 'Casual' }));
        await user.click(screen.getByRole('radio', { name: 'Competitive' }));
        expect(screen.getByRole('radio', { name: 'Casual' })).not.toBeChecked();
        expect(screen.getByRole('radio', { name: 'Competitive' })).toBeChecked();
    });
});
