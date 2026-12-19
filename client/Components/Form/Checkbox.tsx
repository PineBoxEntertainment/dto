import React from 'react';
import classNames from 'classnames';

interface Props { checked?: boolean; children?: React.ReactNode; disabled?: boolean; fieldClass?: string; label?: string; labelClass?: string; name?: string; noGroup?: boolean; onChange?: React.ChangeEventHandler<HTMLInputElement> }

class Checkbox extends React.Component<Props> {
    static displayName = 'Checkbox';
    render() {
        const labelClassName = classNames(this.props.labelClass, this.props.disabled ? 'disabled' : '');
        const checkBox = (<div className={ 'checkbox ' + this.props.fieldClass }>
            <label htmlFor={ this.props.name } className={ labelClassName } >
                <input type='checkbox'
                    id={ this.props.name }
                    disabled={ this.props.disabled }
                    checked={ this.props.checked }
                    onChange={ this.props.onChange } />
                { this.props.label }
            </label>
            { this.props.children }
        </div>);

        if(this.props.noGroup) {
            return checkBox;
        }

        return (
            <div className='form-group'>
                { checkBox }
            </div>
        );
    }
}

export default Checkbox;
