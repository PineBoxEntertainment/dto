import React from 'react';

export type ValidationAttributes = { [Key in `data-${string}`]?: string | number | boolean } & { maxLength?: number };
interface Props { children?: React.ReactNode; fieldClass?: string; label?: string; labelClass?: string; name?: string; noGroup?: boolean; onBlur?: React.FocusEventHandler<HTMLInputElement>; onChange?: React.ChangeEventHandler<HTMLInputElement>; placeholder?: string; type?: React.HTMLInputTypeAttribute; validationAttributes?: ValidationAttributes; value?: string | number }

class Input extends React.Component<Props> {
    static displayName = 'Input';
    render() {
        const inputControl = (
            <div>
                <label htmlFor={ this.props.name } className={ this.props.labelClass + ' control-label' }>{ this.props.label }</label>
                <div className={ this.props.fieldClass }>
                    <input name={ this.props.name } type={ this.props.type } className='form-control' id={ this.props.name }
                        placeholder={ this.props.placeholder } value={ this.props.value } onChange={ this.props.onChange } onBlur={ this.props.onBlur }
                        { ...this.props.validationAttributes } />
                    <span className='text-danger' data-valmsg-replace='true' data-valmsg-for={ this.props.name } />
                </div>
                { this.props.children }
            </div>
        );

        if(this.props.noGroup) {
            return inputControl;
        }

        return (
            <div className='form-group'>
                { inputControl }
            </div>
        );
    }
}

export default Input;
