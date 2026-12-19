import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import $ from 'jquery';
import Form from './Form';
import Select from './Select';

jest.mock('jquery', () => {
    const destroy = jest.fn();
    const valid = jest.fn(() => true);
    const jquery = Object.assign(jest.fn(() => ({ validate: () => ({ destroy }), valid })), {
        validator: { unobtrusive: { parse: jest.fn() } }
    });
    return { __esModule: true, default: jquery };
});

test('late profile values initialize untouched fields while keeping an intentionally empty edited field', async () => {
    const submit = jest.fn();
    const { rerender } = render(<Form name='profile' initialValues={ { email: 'old@example.test' } } onSubmit={ submit } />);
    await userEvent.setup().clear(screen.getByLabelText('Email Address'));
    rerender(<Form name='profile' initialValues={ { email: 'server@example.test', newPassword: 'late-password' } } onSubmit={ submit } />);
    expect(screen.getByLabelText('Email Address')).toHaveValue('');
    expect(screen.getByLabelText('New Password', { exact: true })).toHaveValue('late-password');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Submit' }));
    expect(submit).toHaveBeenCalledWith({ email: '', newPassword: 'late-password', newPasswordAgain: '' });
});

test('registration submits an explicit boolean and preserves a user-unchecked initial checkbox', async () => {
    const submit = jest.fn<void, [import('./values').FormValues['register']]>();
    const { rerender } = render(<Form name='register' initialValues={ { enableGravatar: true } } onSubmit={ submit } />);
    const checkbox = screen.getByRole('checkbox');
    await userEvent.setup().click(checkbox);
    rerender(<Form name='register' initialValues={ { enableGravatar: true } } onSubmit={ submit } />);
    expect(checkbox).not.toBeChecked();
    fireEvent.submit(screen.getByRole('button', { name: 'Submit' }).closest('form')!);
    expect(submit.mock.calls[0][0].enableGravatar).toBe(false);
});

test('validation belongs to the mounted form and is destroyed on unmount', () => {
    const first = render(<Form name='login' />);
    const second = render(<Form name='forgotpassword' />);
    const forms = [...document.querySelectorAll('form')];
    expect($.validator.unobtrusive.parse).toHaveBeenCalledWith(forms[0]);
    expect($.validator.unobtrusive.parse).toHaveBeenCalledWith(forms[1]);
    const validator = $(forms[1]).validate();
    first.unmount(); second.unmount();
    expect(validator?.destroy).toHaveBeenCalled();
});

test('invalid form validation blocks submission', () => {
    const submit = jest.fn();
    const { container } = render(<Form name='login' onSubmit={ submit } />);
    const jquery = $(container.querySelector('form')!);
    jest.mocked(jquery.valid).mockReturnValueOnce(false);
    fireEvent.submit(container.querySelector('form')!);
    expect(submit).not.toHaveBeenCalled();
});

test('select returns the original option for numeric browser values and has an accessible label', async () => {
    const onChange = jest.fn();
    const options = [{ id: 1, title: 'One' }, { id: 2, title: 'Two' }];
    render(<Select name='number' label='Number' options={ options } valueKey='id' nameKey='title' onChange={ onChange } />);
    await userEvent.setup().selectOptions(screen.getByLabelText('Number'), '2');
    expect(onChange).toHaveBeenCalledWith(options[1]);
});
