import React from 'react';

interface Props { apiState?: import('../../reducers/state').ApiStatus; successMessage?: string }

import AlertPanel from './AlertPanel';

class ApiStatus extends React.Component<Props> {
    static displayName = 'ApiStatus';
    render() {
        if(!this.props.apiState || this.props.apiState.loading) {
            return null;
        }

        const error = this.props.apiState.message;

        return (<div>
            { this.props.apiState.success || <AlertPanel type='error' multiLine>{ error }</AlertPanel> }
            { this.props.successMessage && <AlertPanel type='success' message={ this.props.successMessage } /> }
        </div>);
    }
}

export default ApiStatus;
