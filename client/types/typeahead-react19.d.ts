import type { JSX as ReactJSX } from 'react';

// react-bootstrap-typeahead 6.4.1 still returns global JSX.Element in its types.
// Keep this exact alias until upstream uses React.JSX; no props or tags are widened.
declare global {
    namespace JSX {
        type Element = ReactJSX.Element;
    }
}
