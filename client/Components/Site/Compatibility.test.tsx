import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import Notifications, { toastr } from './Notifications';
import AnimatedGroup from './AnimatedGroup';
import Range from '../Form/Range';

afterEach(() => {
    jest.useRealTimers();
});
test('notifications suppress duplicates, expire errors, and require explicit confirmation', () => {
    jest.useFakeTimers();
    const ok = jest.fn();
    render(<Notifications />);
    act(() => {
        toastr.error('A connection error'); toastr.error('A connection error');
    });
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    act(() => jest.advanceTimersByTime(4000));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    act(() => toastr.confirm('Leave this game?', { onOk: ok }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(ok).not.toHaveBeenCalled();
    act(() => toastr.confirm('Leave this game?', { onOk: ok }));
    fireEvent.click(screen.getByRole('button', { name: 'OK' }));
    expect(ok).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
});
test('range control forwards the numeric slider value through the existing change boundary', () => {
    const change = jest.fn<void, [string]>();
    render(<Range value={ 5 } min={ 0 } max={ 10 } step={ 1 } slideStop={ event => change(event.currentTarget.value) } />);
    fireEvent.change(screen.getByRole('slider', { name: 'Reaction timeout' }), { target: { value: '7' } });
    expect(change).toHaveBeenCalledWith('7');
});
test('keyed transitions retain an exiting element until its timeout and dispose cleanly', () => {
    jest.useFakeTimers();
    const props = { transitionName: 'pages', transitionEnterTimeout: 600, transitionLeaveTimeout: 600 };
    const { rerender, unmount } = render(<AnimatedGroup { ...props }><div key='one'>First</div></AnimatedGroup>);
    rerender(<AnimatedGroup { ...props }><div key='two'>Second</div></AnimatedGroup>);
    expect(screen.getByText('First')).toBeInTheDocument();
    act(() => jest.advanceTimersByTime(600));
    expect(screen.queryByText('First')).not.toBeInTheDocument();
    expect(screen.getByText('Second')).toBeInTheDocument();
    unmount();
    act(() => jest.runOnlyPendingTimers());
});
