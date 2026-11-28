import type { RootState } from '../reducers';
import type { BoundActions } from '../ReduxActions/connect';
import TimedComponent from '../Components/Site/TimedComponent';
import React from 'react';
import { connect } from '../ReduxActions/connect';
import moment from 'moment';
import { toastr } from '../Components/Site/Notifications';

import AlertPanel from '../Components/Site/AlertPanel';
import Panel from '../Components/Site/Panel';
import * as actions from '../actions';

type OwnProps = object;
type Props = ReturnType<typeof mapStateToProps> & BoundActions<typeof actions> & OwnProps;
type State = { detailsLoaded: boolean };
class Security extends TimedComponent<Props, State> {
    static displayName = 'Security';
    constructor(props: Props) {
        super(props);

        this.state = {
            detailsLoaded: false
        };
    }

    componentDidMount() {
        this.props.clearSessionStatus();
        if(this.props.user) {
            this.props.loadActiveSessions(this.props.user);

            this.setState({ detailsLoaded: true });
        }
    }

    componentDidUpdate(previous: Props) {
        if(!this.isActivePage) {
            return;
        }
        const props = this.props;
        if(props.sessionRemoved && !previous.sessionRemoved) {
            this.later(() => this.props.clearSessionStatus(), 5000);
        }
        if(!this.state.detailsLoaded && props.user) {
            this.props.loadActiveSessions(props.user);

            this.setState({ detailsLoaded: true });
        }
    }

    onRemoveClick(session: import('../reducers/state').Session, event: React.MouseEvent<HTMLAnchorElement>) {
        event.preventDefault();

        if(!this.props.user) {
            return;
        }

        toastr.confirm('Are you sure you want to remove this session?  It will be logged out and any games in progress may be abandonded.', {
            onOk: () => {
                if(this.props.user) {
                    this.props.removeSession(this.props.user.username, session.id);
                }
            }
        });
    }

    render() {
        let content;
        let successPanel;

        if(this.props.sessionRemoved) {
            successPanel = (
                <AlertPanel message='Session removed successfully' type={ 'success' } />
            );
        }

        const sessions = this.props.sessions ? this.props.sessions.map(session => {
            return (
                <tr key={ session.id }>
                    <td>{ session.ip }</td>
                    <td>{ moment(session.lastUsed).format('YYYY-MM-DD HH:mm') }</td>
                    <td><a href='#' onClick={ this.onRemoveClick.bind(this, session) } className='btn'><span className='glyphicon glyphicon-remove' /></a></td>
                </tr>
            );
        }) : null;
        const table = (this.props.sessions && this.props.sessions.length === 0) ? <div>You have no active sessions.  This shouldn't really happen.</div> : (
            <table className='table table-striped'>
                <thead>
                    <tr>
                        <th>IP Address</th>
                        <th>Last Used</th>
                        <th>Remove</th>
                    </tr>
                </thead>
                <tbody>
                    { sessions }
                </tbody>
            </table>
        );

        if(this.props.loading) {
            content = <div>Loading session details from the server...</div>;
        } else if(this.props.apiError) {
            content = <AlertPanel type='error' message={ this.props.apiError } />;
        } else {
            content = (
                <div className='col-sm-8 col-sm-offset-2 profile full-height'>
                    { successPanel }
                    <Panel title='Active Sessions'>
                        <p className='help-block'>
                            Below you will see the active 'sessions' that you have on the website.
                            If you see any unexpected activity on your account, remove the session and consider changing your password.
                        </p>
                        { table }
                    </Panel>
                </div>);
        }

        return content;
    }
}

function mapStateToProps(state: RootState) {
    return {
        apiError: state.api.REQUEST_SESSIONS?.message,
        loading: state.api.REQUEST_SESSIONS?.loading,
        sessionRemoved: state.user.sessionRemoved,
        sessions: state.user.sessions,
        user: state.account.user
    };
}

export default connect<ReturnType<typeof mapStateToProps>, typeof actions, OwnProps>(mapStateToProps, actions)(Security);
