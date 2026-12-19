interface Props { multiple?: boolean; id: string; values: string[]; defaultSelected?: string[]; onValuesSelected?: (values: string[]) => void; autoFocus?: boolean; buttonTitle?: string }
interface State {selectedValues: string[]}
import React from 'react';

import Typeahead from '../Form/Typeahead';

class TypeaheadLookup extends React.Component<Props, State> {
    constructor(props: Props) {
        super(props);

        this.state = {
            selectedValues: props.defaultSelected || []
        };

        this.handleChange = this.handleChange.bind(this);
        this.handleDoneClick = this.handleDoneClick.bind(this);
    }

    handleChange(values: string[]) {
        this.setState({ selectedValues: values });
    }

    handleDoneClick() {
        if(this.props.onValuesSelected) {
            this.props.onValuesSelected(this.state.selectedValues);
        }
    }

    render() {
        return (
            <div className='keyword-lookup'>
                <Typeahead
                    id={ this.props.id }
                    clearButton
                    labelKey={ 'label' }
                    options={ this.props.values }
                    defaultSelected={ this.props.defaultSelected }
                    multiple={ this.props.multiple ?? true }
                    onChange={ this.handleChange }
                    autoFocus={ this.props.autoFocus }
                />
                <button type='button' onClick={ this.handleDoneClick } className='btn btn-primary'>{ this.props.buttonTitle || 'Done' }</button>
            </div>);
    }
}

export default TypeaheadLookup;
