import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root, RootOptions } from 'react-dom/client';

let root: Root | undefined;
export function renderApplication(tree: ReactNode, options?: RootOptions) {
    if(!root) {
        const container = document.getElementById('component');
        if(!container) {
            throw new Error('Application container is missing');
        }
        root = createRoot(container, options);
    }
    root.render(tree);
}
export function unmountApplication() {
    root?.unmount();
    root = undefined;
}
