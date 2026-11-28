declare module 'react-bootstrap-typeahead' {
    import * as React from 'react';
    export interface TypeaheadProps<Option> {
        id?: string;
        options: Option[];
        labelKey?: string | ((option: Option) => string);
        emptyLabel?: string;
        onChange?: (selected: Option[]) => void;
        onInputChange?: (text: string) => void;
        onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
        placeholder?: string;
        autoFocus?: boolean;
        dropup?: boolean;
        minLength?: number;
        renderMenuItemChildren?: (option: Option, props: { text: string }, index: number) => React.ReactNode;
        submitFormOnEnter?: boolean;
        disabled?: boolean;
        defaultSelected?: Option[];
        clearButton?: boolean;
        multiple?: boolean;
    }
    export class Typeahead<Option> extends React.Component<TypeaheadProps<Option>> {
        getInstance(): { clear(): void; focus(): void };
    }
}
