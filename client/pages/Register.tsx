import type { RootState } from '../reducers';
import type { BoundActions } from '../ReduxActions/connect';
import TimedComponent from '../Components/Site/TimedComponent';
import React from 'react';
import { connect } from '../ReduxActions/connect';

import ApiStatus from '../Components/Site/ApiStatus';
import Panel from '../Components/Site/Panel';
import Form from '../Components/Form/Form';
import Link from '../Components/Site/Link';

import * as actions from '../actions';

type OwnProps = object;
type Props = ReturnType<typeof mapStateToProps> & BoundActions<typeof actions> & OwnProps;
type State = { successMessage?: string; enableGravatar: boolean };
export class Register extends TimedComponent<Props, State> {
    static displayName = 'Register';
    constructor(props: Props) {
        super(props);

        this.onRegister = this.onRegister.bind(this);

        this.state = {
            successMessage: '',
            enableGravatar: true
        };
    }

    componentDidUpdate(previous: Props) {
        if(!this.isActivePage) {
            return;
        }
        const props = this.props;
        if(props.accountRegistered && !previous.accountRegistered) {
            this.setState({ successMessage: 'Your account was successfully registered.  Please verify your account using the link in the email sent to the address you have provided.' });

            this.later(() => {
                this.props.navigate('/');
            }, 2000);
        }
    }

    onRegister(state: import('../Components/Form/values').FormValues['register']) {
        this.props.registerAccount({ username: state.username, password: state.password, email: state.email, enableGravatar: state.enableGravatar });
    }

    onEnableGravatarChanged(event: React.ChangeEvent<HTMLInputElement>) {
        this.setState({ enableGravatar: event.target.checked });
    }

    render() {
        return (
            <div className='col-sm-6 col-sm-offset-3'>
                <ApiStatus apiState={ this.props.apiState } successMessage={ this.state.successMessage } />
                <Panel title='Register an account'>
                    <p>We require information from you in order to service your access to the site.  Please see the <Link href='/privacy'>privacy policy</Link> for details on why we need this information and what we do with it.  Please pay particular attention to the section on avatars.</p>

                    <Form name='register' apiLoading={ this.props.apiState && this.props.apiState.loading } buttonClass='col-sm-offset-4 col-sm-3' buttonText='Register' onSubmit={ this.onRegister } />
                </Panel>
            </div>);
    }
}

function mapStateToProps(state: RootState) {
    return {
        accountRegistered: state.account.registered,
        apiState: state.api.REGISTER_ACCOUNT,
        socket: state.lobby.socket
    };
}

export default connect<ReturnType<typeof mapStateToProps>, typeof actions, OwnProps>(mapStateToProps, actions)(Register);
