import type { RootState } from '../reducers';
import type { BoundActions } from '../ReduxActions/connect';
import TimedComponent from '../Components/Site/TimedComponent';
import React from 'react';
import { connect } from '../ReduxActions/connect';

import AlertPanel from '../Components/Site/AlertPanel';
import Panel from '../Components/Site/Panel';
import Input from '../Components/Form/Input';
import * as actions from '../actions';

type OwnProps = object;
type Props = ReturnType<typeof mapStateToProps> & BoundActions<typeof actions> & OwnProps;
type State = { username: string; detailsLoaded: boolean };
class BlockList extends TimedComponent<Props, State> {
    static displayName = 'BlockList';
    constructor(props: Props) {
        super(props);

        this.state = {
            username: '',
            detailsLoaded: false
        };
    }

    componentDidMount() {
        this.props.clearBlockListStatus();
        if(this.props.user) {
            this.props.loadBlockList(this.props.user);

            this.setState({ detailsLoaded: true });
        }
    }

    componentDidUpdate(previous: Props) {
        if(!this.isActivePage) {
            return;
        }
        const props = this.props;
        if((props.blockListAdded && !previous.blockListAdded) || (props.blockListDeleted && !previous.blockListDeleted)) {
            this.later(() => this.props.clearBlockListStatus(), 5000);
            this.props.authenticateSocket();
        }
        if(!this.state.detailsLoaded && props.user) {
            this.props.loadBlockList(props.user);

            this.setState({ detailsLoaded: true });
        }
    }

    onUsernameChange(event: React.ChangeEvent<HTMLInputElement>) {
        this.setState({ username: event.target.value });
    }

    onAddClick(event: React.MouseEvent<HTMLButtonElement>) {
        event.preventDefault();

        if(this.props.user) {
            this.props.addBlockListEntry(this.props.user, this.state.username);
        }
    }

    onRemoveClick(username: string, event: React.MouseEvent<HTMLAnchorElement>) {
        event.preventDefault();

        if(this.props.user) {
            this.props.removeBlockListEntry(this.props.user, username);
        }
    }

    render() {
        let successPanel;

        if(this.props.blockListAdded) {
            successPanel = <AlertPanel message='Block list entry added successfully' type='success' />;
        }
        if(this.props.blockListDeleted) {
            successPanel = <AlertPanel message='Block list entry removed successfully' type='success' />;
        }

        let content;
        const blockList = this.props.blockList.map(user => {
            return (
                <tr key={ user }>
                    <td>{ user }</td>
                    <td><a href='#' className='btn' onClick={ this.onRemoveClick.bind(this, user) }><span className='glyphicon glyphicon-remove' /></a></td>
                </tr>
            );
        });

        const table = (this.props.blockList && this.props.blockList.length === 0) ? <div>No users currently blocked</div> : (
            <table className='table table-striped blocklist'>
                <thead>
                    <tr>
                        <th>Username</th>
                        <th>Remove</th>
                    </tr>
                </thead>
                <tbody>
                    { blockList }
                </tbody>
            </table>
        );

        let errorBar = this.props.apiRequestSuccess === false ? <AlertPanel type='error' message={ 'An error occurred loading the block list.  Please try again later.' } /> : null;
        errorBar = errorBar || (this.props.apiSuccess === false ? <AlertPanel type='error' message={ this.props.apiMessage } /> : null);

        if(this.props.apiLoading) {
            content = <div>Loading block list from the server...</div>;
        } else {
            content = (
                <div className='col-sm-8 col-sm-offset-2 full-height'>
                    <div className='about-container'>
                        { successPanel }
                        { errorBar }

                        <form className='form form-horizontal'>
                            <Panel title='Block list'>
                                <p>It can sometimes become necessary to prevent someone joining your games, or stop seeing their messages, or both.
                                    Users on this list will not be able to join your games, and you will not see their chat messages or their games.
                                </p>

                                <div className='form-group'>
                                    <Input name='blockee' label='Username' labelClass='col-sm-4' fieldClass='col-sm-4' placeholder='Enter username to block'
                                        type='text' onChange={ this.onUsernameChange.bind(this) } value={ this.state.username } noGroup />
                                    <button className='btn btn-primary col-sm-1' onClick={ this.onAddClick.bind(this) }>Add</button>
                                </div>

                                <h3>Users Blocked</h3>
                                { table }
                            </Panel>
                        </form>
                    </div>
                </div>);
        }

        return content;
    }
}

function mapStateToProps(state: RootState) {
    return {
        apiLoading: state.api.REQUEST_BLOCKLIST ? state.api.REQUEST_BLOCKLIST.loading : undefined,
        apiMessage: state.api.ADD_BLOCKLIST ? state.api.ADD_BLOCKLIST.message : undefined,
        apiSuccess: state.api.ADD_BLOCKLIST ? state.api.ADD_BLOCKLIST.success : undefined,
        apiRequestSuccess: state.api.REQUEST_BLOCKLIST ? state.api.REQUEST_BLOCKLIST.success : undefined,
        blockList: state.user.blockList,
        blockListAdded: state.user.blockListAdded,
        blockListDeleted: state.user.blockListDeleted,
        socket: state.lobby.socket,
        token: state.auth.token,
        user: state.account.user
    };
}

export default connect<ReturnType<typeof mapStateToProps>, typeof actions, OwnProps>(mapStateToProps, actions)(BlockList);
