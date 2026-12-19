import React from 'react';

export interface RadioButtonProps {
    label?: string;
    name?: string;
    onClick?: React.MouseEventHandler<HTMLInputElement>;
    selected?: boolean;
}

class RadioButton extends React.Component<RadioButtonProps> {
    static displayName = 'RadioButton';

    render() {
        return (<label className='radio-inline'>
            <input name={ this.props.name } type='radio' onClick={ this.props.onClick } checked={ !!this.props.selected } readOnly />
            { this.props.label }
        </label>);
    }
}

export default RadioButton;
