import React from 'react';

interface Props { children?: React.ReactNode; onClick?: React.MouseEventHandler<HTMLButtonElement> }

class ConfirmedButton extends React.Component<Props, { showConfirm: boolean }> {
    static displayName = 'ConfirmedButton';
    constructor(props: Props) {
        super(props);

        this.state = {
            showConfirm: false
        };

        this.handleInitialClick = this.handleInitialClick.bind(this);
        this.handleConfirmClick = this.handleConfirmClick.bind(this);
    }

    handleInitialClick(event: React.MouseEvent<HTMLButtonElement>) {
        event.preventDefault();
        this.setState({ showConfirm: true });
    }

    handleConfirmClick(event: React.MouseEvent<HTMLButtonElement>) {
        this.props.onClick?.(event);
        this.setState({ showConfirm: false });
    }

    render() {
        return (
            <span>
                <button className='btn btn-primary' onClick={ this.handleInitialClick }>{ this.props.children }</button>
                { this.state.showConfirm &&
                    <button className='btn btn-danger' onClick={ this.handleConfirmClick }>Confirm</button>
                }
            </span>);
    }
}

export default ConfirmedButton;
