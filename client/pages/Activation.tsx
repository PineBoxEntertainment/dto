import type { RootState } from '../reducers';
import type { BoundActions } from '../ReduxActions/connect';
import TimedComponent from '../Components/Site/TimedComponent';
import React from 'react';

import { connect } from '../ReduxActions/connect';
import AlertPanel from '../Components/Site/AlertPanel';

import * as actions from '../actions';

type OwnProps = { id?: string; token?: string };
type Props = ReturnType<typeof mapStateToProps> & BoundActions<typeof actions> & OwnProps;
type State = { successMessage?: string };
class Activation extends TimedComponent<Props, State> {
    static displayName = 'Activation';
    constructor(props: Props) {
        super(props);

        this.state = {
        };
    }

    componentDidMount() {
        if(this.props.id && this.props.token) {
            this.props.activateAccount({ id: this.props.id, token: this.props.token });
        }
    }

    componentDidUpdate(previous: Props) {
        if(!this.isActivePage) {
            return;
        }
        const props = this.props;
        if(props.accountActivated && !previous.accountActivated) {
            this.setState({ successMessage: 'Your account has been activated.  You will shortly be redirected to the login page.' });

            this.later(() => {
                this.props.navigate('/login');
            }, 3000);
        }
    }

    render() {
        if(!this.props.id || !this.props.token) {
            return <AlertPanel type='error' message='This page is not intended to be viewed directly.  Please click on the link in your email to activate your account' />;
        }

        const errorBar = this.props.apiSuccess === false ? <AlertPanel type='error' message={ this.props.apiMessage } /> : null;
        const successBar = this.state.successMessage ? <AlertPanel type='success' message={ this.state.successMessage } /> : null;

        return (
            <div>
                <div className='col-sm-6 col-sm-offset-3'>
                    { errorBar }
                    { successBar }
                </div>
            </div>);
    }
}

function mapStateToProps(state: RootState) {
    return {
        accountActivated: state.account.activated,
        apiLoading: state.api.ACTIVATE_ACCOUNT ? state.api.ACTIVATE_ACCOUNT.loading : undefined,
        apiMessage: state.api.ACTIVATE_ACCOUNT ? state.api.ACTIVATE_ACCOUNT.message : undefined,
        apiSuccess: state.api.ACTIVATE_ACCOUNT ? state.api.ACTIVATE_ACCOUNT.success : undefined
    };
}

export default connect<ReturnType<typeof mapStateToProps>, typeof actions, OwnProps>(mapStateToProps, actions)(Activation);
