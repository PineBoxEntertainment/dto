import React from 'react';
interface Props<Option extends object> {
    options: Option[]; blankOption?: Option; valueKey?: keyof Option; nameKey?: keyof Option;
    value?: string | number; onChange?: (option: Option | undefined) => void;
    onBlur?: React.FocusEventHandler<HTMLSelectElement>; name?: string; label?: string;
    fieldClass?: string; labelClass?: string; validationMessage?: string;
    button?: { text: string; onClick: React.MouseEventHandler<HTMLButtonElement> };
}
export default class Select<Option extends object> extends React.Component<Props<Option>> {
    static displayName = 'Select';
    private value(option: Option): string | number | undefined {
        const value = this.props.valueKey ? option[this.props.valueKey] : 'value' in option ? option.value : undefined;
        return typeof value === 'string' || typeof value === 'number' ? value : undefined;
    }
    private label(option: Option): string {
        const value = this.props.nameKey ? option[this.props.nameKey] : 'name' in option ? option.name : undefined;
        return value === undefined || value === null ? '' : String(value);
    }
    render() {
        const options = this.props.blankOption ? [this.props.blankOption, ...this.props.options] : this.props.options;
        return <div className='form-group'>
            <label htmlFor={ this.props.name } className={ this.props.labelClass + ' control-label' }>{ this.props.label }</label>
            <div className={ this.props.fieldClass }>
                <select style={ this.props.button ? { display: 'inline-block', width: '67%' } : {} } className='form-control'
                    id={ this.props.name } value={ this.props.value } onBlur={ this.props.onBlur }
                    onChange={ event => this.props.onChange?.(options.find(option => String(this.value(option)) === event.currentTarget.value)) }>
                    { options.map((option, index) => <option key={ index === 0 && this.props.blankOption ? 'default' : this.value(option) } value={ this.value(option) }>{ this.label(option) }</option>) }
                </select>
                { this.props.validationMessage && <span className='help-block'>{ this.props.validationMessage }</span> }
                { this.props.button && <button className='btn btn-default select-button' onClick={ this.props.button.onClick }>{ this.props.button.text }</button> }
            </div>
        </div>;
    }
}
