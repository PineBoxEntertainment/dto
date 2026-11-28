import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';

let root: Root | undefined;
export function renderApplication(tree: ReactNode) {
    if(!root) {
        const container = document.getElementById('component');
        if(!container) {
            throw new Error('Application container is missing');
        }
        root = createRoot(container);
    }
    root.render(tree);
}
export function unmountApplication() {
    root?.unmount();
    root = undefined;
}
