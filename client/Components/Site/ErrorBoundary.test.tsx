import { render, screen } from '@testing-library/react';
import ErrorBoundary from './ErrorBoundary';
import Raven from 'raven-js';

jest.mock('raven-js', () => ({ __esModule: true, default: { captureException: jest.fn(), lastEventId: jest.fn() } }));
function Broken(): never {
    throw new Error('Rendering failed');
}

test('render failure is reported and changing the route recovers the boundary', () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
        const { rerender } = render(<ErrorBoundary errorPath='/broken' message='Please return'><Broken /></ErrorBoundary>);
        expect(screen.getByText('Please return')).toBeVisible();
        expect(Raven.captureException).toHaveBeenCalledTimes(1);
        expect(Raven.captureException).toHaveBeenCalledWith(expect.any(Error), expect.objectContaining({ extra: expect.any(Object) as unknown }));
        rerender(<ErrorBoundary errorPath='/recovered'><p>Recovered page</p></ErrorBoundary>);
        expect(screen.getByText('Recovered page')).toBeVisible();
    } finally {
        consoleError.mockRestore();
    }
});
