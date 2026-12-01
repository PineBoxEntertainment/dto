import type { RootState } from '../reducers';
import type { BoundActions } from '../ReduxActions/connect';
import TimedComponent from '../Components/Site/TimedComponent';
import React from 'react';
import { connect } from '../ReduxActions/connect';
import moment from 'moment';

import Form from '../Components/Form/Form';
import Checkbox from '../Components/Form/Checkbox';
import Panel from '../Components/Site/Panel';
import ApiStatus from '../Components/Site/ApiStatus';

import * as actions from '../actions';

type OwnProps = object;
type Props = ReturnType<typeof mapStateToProps> & BoundActions<typeof actions> & OwnProps;
interface UserAdminState { permissions: import('../contracts/data').UserPermissions; disabled?: boolean; verified?: boolean; username: string; successMessage?: string }
type State = UserAdminState;
class UserAdmin extends TimedComponent<Props, State> {
    static displayName = 'UserAdmin';
    declare defaultPermissions: import('../contracts/data').UserPermissions;
    declare permissions: { name: keyof import('../contracts/data').UserPermissions; label: string }[];
    constructor(props: Props) {
        super(props);

        this.defaultPermissions = {
            canEditNews: false,
            canManageUsers: false,
            canManagePermissions: false,
            canManageGames: false,
            canManageNodes: false,
            canModerateChat: false,
            canManageMotd: false,
            canManageEvents: false,
            isAdmin: false,
            isContributor: false,
            isSupporter: false
        };

        this.state = {
            permissions: this.props.currentUser ? (this.props.currentUser.permissions || this.defaultPermissions) : this.defaultPermissions,
            disabled: !!this.props.currentUser?.disabled,
            verified: !!this.props.currentUser?.verified,
            username: ''
        };

        this.permissions = [
            { name: 'canEditNews', label: 'News Editor' },
            { name: 'canManageUsers', label: 'User Manager' },
            { name: 'canManagePermissions', label: 'Permissions Manager' },
            { name: 'canManageGames', label: 'Games Manager' },
            { name: 'canManageNodes', label: 'Node Manager' },
            { name: 'canModerateChat', label: 'Chat Moderator' },
            { name: 'canManageMotd', label: 'Motd Manager' },
            { name: 'canManageBanlist', label: 'Banlist Manager' },
            { name: 'canManageEvents', label: 'Events Manager' },
            { name: 'isAdmin', label: 'Site Admin' },
            { name: 'isContributor', label: 'Contributor' },
            { name: 'isSupporter', label: 'Supporter' }
        ];

        this.onDisabledChanged = this.onDisabledChanged.bind(this);
        this.onVerifiedChanged = this.onVerifiedChanged.bind(this);
        this.onFindClick = this.onFindClick.bind(this);
    }

    componentDidUpdate(previous: Props) {
        if(!this.isActivePage) {
            return;
        }
        const props = this.props;
        if(previous.currentUser !== props.currentUser) {
            this.setState({
                permissions: props.currentUser ? (props.currentUser.permissions || this.defaultPermissions) : this.defaultPermissions,
                disabled: props.currentUser ? props.currentUser.disabled : false,
                verified: !!props.currentUser?.verified
            });
        }

        if(props.userSaved && !previous.userSaved) {
            this.later(() => {
                props.clearUserStatus();
            }, 5000);
            this.setState({ successMessage: 'User saved successfully.' });
        } else if(previous.userSaved && !props.userSaved) {
            this.setState({ successMessage: undefined });
        }
    }

    onFindClick(state: import('../Components/Form/values').FormValues['userAdmin']) {
        this.props.findUser(state.username);
    }

    onSaveClick(event: React.MouseEvent<HTMLButtonElement>) {
        event.preventDefault();

        if(this.props.currentUser) {
            this.props.saveUser({ ...this.props.currentUser, permissions: { ...this.state.permissions },
                disabled: this.state.disabled, verified: this.state.verified });
        }
    }

    onClearClick(event: React.MouseEvent<HTMLButtonElement>) {
        event.preventDefault();

        if(this.props.currentUser) {
            this.props.clearUserSessions(this.props.currentUser.username);
        }
    }

    onPermissionToggle(field: keyof import('../contracts/data').UserPermissions, event: React.ChangeEvent<HTMLInputElement>) {
        this.setState({ permissions: { ...this.state.permissions, [field]: event.currentTarget.checked } });
    }

    onDisabledChanged(event: React.ChangeEvent<HTMLInputElement>) {
        this.setState({ disabled: event.target.checked });
    }

    onVerifiedChanged(event: React.ChangeEvent<HTMLInputElement>) {
        this.setState({ verified: event.target.checked });
    }

    onLinkedUserClick(name: string) {
        this.setState({ username: name });

        this.props.findUser(name);
    }

    render() {
        let renderedUser = null;

        if(this.props.currentUser) {
            const permissions = this.permissions.map(permission => {
                return (<Checkbox key={ permission.name } name={ 'permissions.' + permission.name } label={ permission.label } fieldClass='col-xs-4'
                    onChange={ this.onPermissionToggle.bind(this, permission.name) } checked={ !!this.state.permissions[permission.name] } />);
            });

            renderedUser = (
                <div>
                    <form className='form'>
                        <Panel title={ `${this.props.currentUser.username} - User details` }>
                            <dl className='dl-horizontal'>
                                <dt>Username:</dt><dd>{ this.props.currentUser.username }</dd>
                                <dt>Email:</dt><dd>{ this.props.currentUser.email }</dd>
                                <dt>Registered:</dt><dd>{ moment(this.props.currentUser.registered).format('YYYY-MM-DD HH:MM') }</dd>
                            </dl>

                            <Checkbox name={ 'disabled' } label='Disabled' fieldClass='col-xs-4'
                                onChange={ this.onDisabledChanged } checked={ !!this.state.disabled } />
                            <Checkbox name={ 'verified' } label='Verified' fieldClass='col-xs-4'
                                onChange={ this.onVerifiedChanged } checked={ this.state.verified } />
                        </Panel>
                        { this.props.currentUser && this.props.currentUser.linkedAccounts &&
                            <Panel title='Possibly linked accounts'>
                                <ul className='list'>
                                    { this.props.currentUser.linkedAccounts.map(name => {
                                        return <li key={ name }><a href='#' onClick={ event => {
                                            event.preventDefault(); this.onLinkedUserClick(name);
                                        } }>{ name }</a></li>;
                                    }) }
                                </ul>
                            </Panel>
                        }
                        { this.props.currentUser && this.props.currentUser.tokens &&
                            <Panel title='Sessions'>
                                <table className='table table-striped'>
                                    <thead>
                                        <tr>
                                            <th>IP Address</th>
                                            <th>Last Used</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        { this.props.currentUser.tokens.map(token => {
                                            return (<tr key={ token._id }>
                                                <td>{ token.ip }</td>
                                                <td>{ moment(token.lastUsed).format('YYYY-MM-DD HH:MM') }</td>
                                            </tr>);
                                        }) }
                                    </tbody>
                                </table>
                            </Panel> }
                        { this.props.user && this.props.user.permissions.canManagePermissions ?
                            <Panel title='Permissions'>
                                <div>
                                    { permissions }
                                </div>
                            </Panel> : null }
                        <button type='button' className='btn btn-primary col-xs-3' onClick={ this.onClearClick.bind(this) }>Clear sessions</button>
                        <button type='button' className='btn btn-primary col-xs-3' onClick={ this.onSaveClick.bind(this) }>Save { this.props.apiSaveState && this.props.apiSaveState.loading && <span className='spinner button-spinner' /> }</button>
                    </form>
                </div>
            );
        }

        const apiState = this.props.apiState?.status === 404 ? { ...this.props.apiState, message: 'User was not found.' } : this.props.apiState;

        return (<div className='col-sm-offset-2 col-sm-8'>
            <ApiStatus apiState={ apiState } successMessage={ this.state.successMessage } />
            <Panel title='User administration'>
                <Form name='userAdmin' apiLoading={ this.props.apiState && this.props.apiState.loading } buttonClass='col-sm-offset-4 col-sm-3' buttonText='Search' onSubmit={ this.onFindClick } />
            </Panel>
            { renderedUser }
        </div>);
    }
}

function mapStateToProps(state: RootState) {
    return {
        apiSaveState: state.api.SAVE_USER,
        apiState: state.api.REQUEST_FINDUSER,
        currentUser: state.admin.currentUser,
        user: state.account.user,
        userSaved: state.admin.userSaved
    };
}

export default connect<ReturnType<typeof mapStateToProps>, typeof actions, OwnProps>(mapStateToProps, actions)(UserAdmin);
