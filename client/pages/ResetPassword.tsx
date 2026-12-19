import type { RootState } from '../reducers';
import type { BoundActions } from '../ReduxActions/connect';
import TimedComponent from '../Components/Site/TimedComponent';
import React from 'react';

import { connect } from '../ReduxActions/connect';
import AlertPanel from '../Components/Site/AlertPanel';
import Panel from '../Components/Site/Panel';
import Form from '../Components/Form/Form';

import * as actions from '../actions';

type OwnProps = { id?: string; token?: string };
type Props = ReturnType<typeof mapStateToProps> & BoundActions<typeof actions> & OwnProps;
type State = { successMessage?: string };
class ResetPassword extends TimedComponent<Props, State> {
    static displayName = 'ResetPassword';
    constructor(props: Props) {
        super(props);

        this.onSubmit = this.onSubmit.bind(this);

        this.state = {};
    }

    componentDidUpdate(previous: Props) {
        if(!this.isActivePage) {
            return;
        }
        const props = this.props;
        if(props.accountPasswordReset && !previous.accountPasswordReset) {
            this.setState({ successMessage: 'Your password has been changed.  You will shortly be redirected to the login page.' });

            this.later(() => {
                this.props.navigate('/login');
            }, 3000);
        }
    }

    onSubmit(state: import('../Components/Form/values').FormValues['resetpassword']) {
        if(this.props.id && this.props.token) {
            this.props.resetPassword({ id: this.props.id, token: this.props.token, newPassword: state.password });
        }
    }

    render() {
        if(!this.props.id || !this.props.token) {
            return <AlertPanel type='error' message='This page is not intended to be viewed directly.  Please click on the link in your email to reset your password' />;
        }

        const errorBar = this.props.apiSuccess === false ? <AlertPanel type='error' message={ this.props.apiMessage } /> : null;
        const successBar = this.state.successMessage ? <AlertPanel type='success' message={ this.state.successMessage } /> : null;

        return (
            <div>
                <div className='col-sm-6 col-sm-offset-3'>
                    { errorBar }
                    { successBar }
                    <Panel title='Reset password'>
                        <Form name='resetpassword' apiLoading={ this.props.apiLoading } buttonText='Submit' onSubmit={ this.onSubmit } />
                    </Panel>
                </div>
            </div>);
    }
}

function mapStateToProps(state: RootState) {
    return {
        accountPasswordReset: state.account.passwordReset,
        apiLoading: state.api.RESETPASSWORD_ACCOUNT ? state.api.RESETPASSWORD_ACCOUNT.loading : undefined,
        apiMessage: state.api.RESETPASSWORD_ACCOUNT ? state.api.RESETPASSWORD_ACCOUNT.message : undefined,
        apiSuccess: state.api.RESETPASSWORD_ACCOUNT ? state.api.RESETPASSWORD_ACCOUNT.success : undefined
    };
}

export default connect<ReturnType<typeof mapStateToProps>, typeof actions, OwnProps>(mapStateToProps, actions)(ResetPassword);
