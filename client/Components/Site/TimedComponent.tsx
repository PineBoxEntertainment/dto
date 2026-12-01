import React from 'react';

// Page-owned delays are cancelled when navigating away.
export default class TimedComponent<Props, State> extends React.Component<Props, State> {
    private timers = new Set<number>();
    private pagePath = window.location.pathname;
    protected get isActivePage(): boolean {
        return window.location.pathname === this.pagePath;
    }
    protected later(callback: () => void, delay: number): void {
        const timer = window.setTimeout(() => {
            this.timers.delete(timer);
            if(this.isActivePage) {
                callback();
            }
        }, delay);
        this.timers.add(timer);
    }
    componentWillUnmount() {
        for(const timer of this.timers) {
            window.clearTimeout(timer);
        }
        this.timers.clear();
    }
}
