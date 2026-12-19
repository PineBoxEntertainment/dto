import type { RootState } from '../reducers';
import type { BoundActions } from '../ReduxActions/connect';
import TimedComponent from '../Components/Site/TimedComponent';
import React from 'react';
import { connect } from '../ReduxActions/connect';

import ApiStatus from '../Components/Site/ApiStatus';

import * as actions from '../actions';

type OwnProps = object;
type Props = ReturnType<typeof mapStateToProps> & BoundActions<typeof actions> & OwnProps;
type State = { successMessage?: string };
class Logout extends TimedComponent<Props, State> {
    static displayName = 'Logout';
    constructor(props: Props) {
        super(props);

        this.state = {};
    }

    componentDidMount() {
        this.props.logout();
    }

    componentDidUpdate(previous: Props) {
        if(!this.isActivePage) {
            return;
        }
        const props = this.props;
        if(props.loggedOut && !previous.loggedOut) {
            this.setState({ successMessage: 'You were successfully logged out, redirecting you shortly.' });

            this.later(() => {
                this.props.navigate('/');
            }, 2000);
        }
    }

    render() {
        return (
            <div className='col-sm-6 col-sm-offset-3'>
                <ApiStatus apiState={ this.props.apiState } successMessage={ this.state.successMessage } />

                { this.props.apiState && this.props.apiState.loading && <span>Logging you out of your account, please wait...</span> }
            </div>);
    }
}

function mapStateToProps(state: RootState) {
    return {
        apiState: state.api.LOGOUT_ACCOUNT,
        loggedOut: state.account.loggedOut
    };
}

export default connect<ReturnType<typeof mapStateToProps>, typeof actions, OwnProps>(mapStateToProps, actions)(Logout);
