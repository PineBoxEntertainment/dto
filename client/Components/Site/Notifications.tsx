import React, { useEffect, useState } from 'react';

interface Notice { id: string; message: string; onOk?: () => void }
let notices: Notice[] = [];
const listeners = new Set<() => void>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
function publish() {
    for(const listener of listeners) {
        listener();
    }
}
export function dismiss(id: string) {
    clearTimeout(timers.get(id)); timers.delete(id);
    notices = notices.filter(notice => notice.id !== id); publish();
}
function show(notice: Notice, duration: number) {
    dismiss(notice.id);
    notices = [notice, ...notices];
    if(duration) {
        timers.set(notice.id, setTimeout(() => dismiss(notice.id), duration));
    }
    publish();
}

export const toastr = {
    error(message: string) {
        show({ id: 'error:' + message, message }, 4000);
    },
    confirm(message: string, { onOk }: { onOk: () => void }) {
        show({ id: 'confirm:' + message, message, onOk }, 0);
    }
};
export default function Notifications() {
    const [visible, setVisible] = useState(notices);
    useEffect(() => {
        const update = () => setVisible(notices);
        listeners.add(update); update();
        return () => {
            listeners.delete(update);
        };
    }, []);
    return <div className='notifications' style={ { position: 'fixed', top: 65, right: 16, zIndex: 10000, maxWidth: 400 } }>
        { visible.map(notice => <div key={ notice.id } className='panel panel-primary notification' role={ notice.onOk ? 'alertdialog' : 'alert' } aria-label={ notice.onOk ? 'Confirmation' : undefined }>
            <div className='panel-body'><p>{ notice.message }</p>
                { notice.onOk && <button className='btn btn-primary' onClick={ () => {
                    dismiss(notice.id); notice.onOk?.();
                } }>OK</button> }
                <button className='btn btn-default' onClick={ () => dismiss(notice.id) }>{ notice.onOk ? 'Cancel' : 'Close' }</button>
            </div>
        </div>) }
    </div>;
}
