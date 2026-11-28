import type { TypeaheadProps as importProps } from 'react-bootstrap-typeahead';
import { Typeahead } from 'react-bootstrap-typeahead';
import React from 'react';

interface Props<Option> extends importProps<Option> {
    children?: React.ReactNode; label?: string; name?: string; labelClass?: string; fieldClass?: string;
    validationMessage?: string; noGroup?: boolean; value?: string;
}
class Input<Option = string> extends React.Component<Props<Option>> {
    static displayName = 'Input';
    private typeahead = React.createRef<Typeahead<Option>>();
    clear() {
        this.typeahead.current?.getInstance().clear();
    }

    render() {
        const label = this.props.label ? <label htmlFor={ this.props.name } className={ this.props.labelClass + ' control-label' }>{ this.props.label }</label> : null;
        const control = (
            <div>
                { label }
                <div className={ this.props.fieldClass }>
                    <Typeahead id={ this.props.id } ref={ this.typeahead } options={ this.props.options } labelKey={ this.props.labelKey } emptyLabel={ this.props.emptyLabel }
                        onChange={ this.props.onChange } placeholder={ this.props.placeholder } autoFocus={ this.props.autoFocus } dropup={ this.props.dropup }
                        minLength={ this.props.minLength } onInputChange={ this.props.onInputChange } renderMenuItemChildren={ this.props.renderMenuItemChildren }
                        submitFormOnEnter={ this.props.submitFormOnEnter } onKeyDown={ this.props.onKeyDown } disabled={ this.props.disabled } defaultSelected={ this.props.defaultSelected }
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
