import React from 'react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Typeahead from '../Form/Typeahead';
import Captcha from '../Form/Captcha';
import DiscordEmbed from '../Lobby/DiscordEmbed';

test('typeahead selects the original typed object and its current ref clears input', async () => {
    const option = { username: 'Alice' };
    const change = jest.fn<void, [{ username: string }[]]>();
    const ref = React.createRef<Typeahead<typeof option>>();
    render(<Typeahead ref={ ref } id='typed-option' label='User' options={ [option] } labelKey='username' onChange={ change } />);
    await userEvent.setup().type(screen.getByRole('combobox', { name: 'User' }), 'Ali');
    await userEvent.setup().click(await screen.findByRole('option', { name: 'Alice' }));
    expect(change).toHaveBeenLastCalledWith([option]);
    expect(change.mock.calls.at(-1)?.[0][0]).toBe(option);
    act(() => ref.current?.clear());
    expect(screen.getByRole('combobox', { name: 'User' })).toHaveValue('');
});
test('CAPTCHA mounts against a fake Google API, forwards tokens and resets on unmount', () => {
    const onChange = jest.fn();
    const reset = jest.fn();
    const api = { render: jest.fn<number, [HTMLElement, { callback: (value: string) => void }]>(() => 17), reset };
    Object.defineProperty(window, 'grecaptcha', { configurable: true, value: api });
    try {
        const { unmount } = render(<Captcha sitekey='local-test-key' onChange={ onChange } />);
        expect(api.render).toHaveBeenCalledTimes(1);
        act(() => api.render.mock.calls[0][1].callback('local-test-token'));
        expect(onChange).toHaveBeenCalledWith('local-test-token');
        unmount();
        expect(reset).toHaveBeenCalledWith(17);
    } finally {
        Reflect.deleteProperty(window, 'grecaptcha');
    }
});
test('Discord embed encodes configured parameters and unmounts without a global message listener', () => {
    const listen = jest.spyOn(window, 'addEventListener');
    const { unmount } = render(<DiscordEmbed server='123' channel='456' username='User & Guest' avatar='https://example.invalid/avatar?a=1&b=2' />);
    const iframe = screen.getByTitle('Discord chat embed');
    const url = new URL(iframe.getAttribute('src')!);
    expect(url.pathname).toBe('/channels/123/456/');
    expect(url.searchParams.get('username')).toBe('User & Guest');
    expect(url.searchParams.get('avatar')).toBe('https://example.invalid/avatar?a=1&b=2');
    expect(listen.mock.calls.filter(([type]) => type === 'message')).toHaveLength(0);
    unmount();
    expect(screen.queryByTitle('Discord chat embed')).not.toBeInTheDocument();
    listen.mockRestore();
});
