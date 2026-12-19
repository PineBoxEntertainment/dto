import type { RootState } from '../reducers';
import type { BoundActions } from '../ReduxActions/connect';
import TimedComponent from '../Components/Site/TimedComponent';
import React from 'react';
import { connect } from '../ReduxActions/connect';

import Link from '../Components/Site/Link';
import AlertPanel from '../Components/Site/AlertPanel';
import Panel from '../Components/Site/Panel';
import Form from '../Components/Form/Form';
import * as actions from '../actions';

type OwnProps = object;
type Props = ReturnType<typeof mapStateToProps> & BoundActions<typeof actions> & OwnProps;
type State = object;
class Login extends TimedComponent<Props, State> {
    static displayName = 'Login';
    constructor(props: Props) {
        super(props);

        this.onLogin = this.onLogin.bind(this);
    }

    componentDidUpdate(previous: Props) {
        if(!this.isActivePage) {
            return;
        }
        const props = this.props;
        if(props.loggedIn && !previous.loggedIn) {
            this.props.authenticateSocket();

            this.props.navigate('/');
        }
    }

    onLogin(state: import('../Components/Form/values').FormValues['login']) {
        this.props.loginAccount({ username: state.username, password: state.password });
    }

    render() {
        const errorBar = this.props.apiSuccess === false ? <AlertPanel type='error' message={ this.props.apiMessage } /> : null;

        return (
            <div className='col-sm-6 col-sm-offset-3'>
                { errorBar }
                <Panel title='Login'>
                    <Form name='login' apiLoading={ this.props.apiLoading } buttonClass='col-sm-offset-2 col-sm-3' buttonText='Log In' onSubmit={ this.onLogin }>
                        <div className='form-group'>
                            <div className='col-sm-offset-2 col-sm-10'>
                                <Link href='/forgot'>Forgot your password?</Link>
                            </div>
                        </div>
                    </Form>
                </Panel>
            </div>);
    }
}

function mapStateToProps(state: RootState) {
    return {
        apiLoading: state.api.LOGIN_ACCOUNT ? state.api.LOGIN_ACCOUNT.loading : undefined,
        apiMessage: state.api.LOGIN_ACCOUNT ?
            state.api.LOGIN_ACCOUNT.status === 401 ? 'Invalid username or password.  Please check and try again' : state.api.LOGIN_ACCOUNT.message : undefined,
        apiSuccess: state.api.LOGIN_ACCOUNT ? state.api.LOGIN_ACCOUNT.success : undefined,
        loggedIn: state.account.loggedIn,
        loggedInToken: state.auth.token,
        loggedInUser: state.account.user,
        socket: state.lobby.socket
    };
}

export default connect<ReturnType<typeof mapStateToProps>, typeof actions, OwnProps>(mapStateToProps, actions)(Login);
