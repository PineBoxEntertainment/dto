import type { TypeaheadComponentProps, TypeaheadRef } from 'react-bootstrap-typeahead';
import { Typeahead } from 'react-bootstrap-typeahead';
import React from 'react';

interface Props<Option> extends Omit<TypeaheadComponentProps, 'options' | 'labelKey' | 'onChange' | 'defaultSelected' | 'renderMenuItemChildren'> {
    options: Option[]; labelKey?: string | ((option: Option) => string); onChange?: (selected: Option[]) => void;
    defaultSelected?: Option[]; renderMenuItemChildren?: (option: Option, props: { text: string }, index: number) => React.ReactNode;
    submitFormOnEnter?: boolean;
    children?: React.ReactNode; label?: string; name?: string; labelClass?: string; fieldClass?: string;
    validationMessage?: string; noGroup?: boolean; value?: string;
}
class Input<Option extends string | object = string> extends React.Component<Props<Option>> {
    static displayName = 'Input';
    private typeahead = React.createRef<TypeaheadRef>();
    clear() {
        this.typeahead.current?.clear();
    }

    render() {
        const options = new Map<string | object, Option>(this.props.options.map(option => [option, option]));
        const label = this.props.label ? <label htmlFor={ this.props.name || this.props.id } className={ this.props.labelClass + ' control-label' }>{ this.props.label }</label> : null;
        const control = (
            <div>
                { label }
                <div className={ this.props.fieldClass }>
                    <Typeahead id={ this.props.id } inputProps={ { id: this.props.name || this.props.id } } ref={ this.typeahead } options={ this.props.options } labelKey={ option => {
                        const own = options.get(option);
                        if(own === undefined) {
                            return '';
                        }
                        if(typeof this.props.labelKey === 'function') {
                            return this.props.labelKey(own);
                        }
                        return typeof own === 'string' ? own : String(Reflect.get(own, this.props.labelKey || 'label') || '');
                    } } emptyLabel={ this.props.emptyLabel }
                    onChange={ selected => this.props.onChange?.(selected.flatMap(value => {
                        const own = options.get(value);
                        return own === undefined ? [] : [own];
                    })) } placeholder={ this.props.placeholder } autoFocus={ this.props.autoFocus } dropup={ this.props.dropup }
                    minLength={ this.props.minLength } onInputChange={ this.props.onInputChange } renderMenuItemChildren={ this.props.renderMenuItemChildren ? (option, props, index) => {
                        const own = options.get(option);
                        return <>{ own !== undefined && this.props.renderMenuItemChildren?.(own, props, index) }</>;
                    } : undefined }
                    onKeyDown={ this.props.onKeyDown } disabled={ this.props.disabled } defaultSelected={ this.props.defaultSelected }
                    clearButton={ this.props.clearButton } multiple={ this.props.multiple } />
                    { this.props.validationMessage ? <span className='help-block'>{ this.props.validationMessage } </span> : null }
                </div>
                { this.props.children }
            </div>
        );

        if(this.props.noGroup) {
            return control;
        }

        return (
            <div className='form-group'>
                { control }
            </div>);
    }
}

export default Input;
