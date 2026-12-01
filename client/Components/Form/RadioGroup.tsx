import React from 'react';

interface Button { value: string; label?: string }
interface Props { buttons: Button[]; onValueSelected?: (value: string) => void }
interface State { selectedButton?: Button }

import RadioButton from './RadioButton';

class RadioGroup extends React.Component<Props, State> {
    static displayName = 'RadioGroup';
    constructor(props: Props) {
        super(props);

        this.state = { selectedButton: undefined};
    }

    onRadioButtonClick(button: Button) {
        this.setState({ selectedButton: button });

        if(this.props.onValueSelected) {
            this.props.onValueSelected(button.value);
        }
    }

    isButtonSelected(button: Button) {
        if(!button || !this.state.selectedButton) {
            return false;
        }

        return this.state.selectedButton.value === button.value;
    }

    render() {
        const buttons = this.props.buttons.map(button => {
            return <RadioButton key={ button.value } name={ button.value } label={ button.label } onClick={ this.onRadioButtonClick.bind(this, button) } selected={ this.isButtonSelected(button) } />;
        });

        return (<div>
            { buttons }
        </div>);
    }
}

export default RadioGroup;
