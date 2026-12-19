import Raven from 'raven-js';
import type { RootOptions } from 'react-dom/client';

// Boundaries report their own caught errors. React 19 no longer rethrows render
// failures, so root failures need an explicit reporter as well.
export const productionRootOptions: RootOptions = {
    onUncaughtError(error, info) {
        Raven.captureException(error, { extra: info });
        console.error(error);
    }
};
