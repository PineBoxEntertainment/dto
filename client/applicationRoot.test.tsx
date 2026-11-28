import React, { StrictMode, useEffect, useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import Raven from 'raven-js';
import { productionRootOptions } from './errorReporting';
import { act, screen } from '@testing-library/react';
import { renderApplication, unmountApplication } from './applicationRoot';

beforeEach(() => {
    document.body.innerHTML = '<div id="component"></div>';
});
afterEach(() => {
    act(() => unmountApplication()); document.body.innerHTML = '';
});
test('persistent root batches asynchronous updates and cleans its subscription once', async () => {
    const commits: number[] = [];
    const cleanup = jest.fn();
    let update: (() => void) | undefined;
    function Probe() {
        const [value, setValue] = useState(0);
        useLayoutEffect(() => {
            commits.push(value);
        }, [value]);
        useEffect(() => {
            update = () => {
                setValue(value => value + 1); setValue(value => value + 1);
            };
            return cleanup;
        }, []);
        return <div>Count { value }</div>;
    }
    act(() => renderApplication(<Probe />));
    await act(async () => {
        await Promise.resolve(); update?.();
    });
    expect(screen.getByText('Count 2')).toBeInTheDocument();
    expect(commits).toEqual([0, 2]);
    act(() => renderApplication(<Probe />));
    expect(screen.getByText('Count 2')).toBeInTheDocument();
    expect(cleanup).not.toHaveBeenCalled();
    act(() => unmountApplication());
    expect(cleanup).toHaveBeenCalledTimes(1);
});
test('StrictMode effect replay leaves exactly one live subscription and none after unmount', () => {
    let subscriptions = 0;
    function Probe() {
        useEffect(() => {
            subscriptions++; return () => {
                subscriptions--;
            };
        }, []);
        return <div>Mounted</div>;
    }
    act(() => renderApplication(<StrictMode><Probe /></StrictMode>));
    expect(subscriptions).toBe(1);
    act(() => unmountApplication());
    expect(subscriptions).toBe(0);
});

jest.mock('raven-js', () => ({ __esModule: true, default: { captureException: jest.fn() } }));

test('uncaught root rendering failures reach the production reporter once in React 19', () => {
    const error = new Error('Root render failed');
    function Broken(): never {
        throw error;
    }
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
        flushSync(() => renderApplication(<Broken />, productionRootOptions));
        expect(Raven.captureException).toHaveBeenCalledTimes(1);
        expect(Raven.captureException).toHaveBeenCalledWith(error, { extra: expect.objectContaining({ componentStack: expect.any(String) as unknown }) as unknown });
        expect(consoleError).toHaveBeenCalledWith(error);
    } finally {
        consoleError.mockRestore();
    }
});
