import React from 'react';

interface Props { children?: React.ReactNode; fieldClass?: string; label?: string; labelClass?: string; name?: string; onBlur?: React.FocusEventHandler<HTMLTextAreaElement>; onChange?: React.ChangeEventHandler<HTMLTextAreaElement>; placeholder?: string; rows?: number | string; validationAttributes?: import('./Input').ValidationAttributes; value?: string }

class TextArea extends React.Component<Props> {
    static displayName = 'TextArea';
    render() {
        let labelClass = 'control-label';
        if(this.props.labelClass) {
            labelClass += ` ${this.props.labelClass}`;
        }

        return (
            <div className='form-group'>
                <label htmlFor={ this.props.name } className={ labelClass }>{ this.props.label }</label>
                <div className={ this.props.fieldClass }>
                    <textarea
                        id={ this.props.name }
                        name={ this.props.name }
                        rows={ this.props.rows === undefined ? undefined : Number(this.props.rows) }
                        className='form-control'
                        placeholder={ this.props.placeholder }
                        value={ this.props.value }
                        onChange={ this.props.onChange }
                        onBlur={ this.props.onBlur }
                        { ...this.props.validationAttributes } />
                    <span className='text-danger' data-valmsg-replace='true' data-valmsg-for={ this.props.name } />
                </div>
                { this.props.children }
            </div>
        );
    }
}

export default TextArea;
