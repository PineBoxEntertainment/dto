import type { RootState } from '../../reducers';
import type { BoundActions } from '../../ReduxActions/connect';
import TimedComponent from '../../Components/Site/TimedComponent';
import React from 'react';
import { connect } from '../../ReduxActions/connect';

import AlertPanel from '../Site/AlertPanel';
import Panel from '../Site/Panel';
import * as actions from '../../actions';

type OwnProps = object;
type State = { password: string };
type Props = ReturnType<typeof mapStateToProps> & BoundActions<typeof actions> & OwnProps;
class PasswordGame extends TimedComponent<Props, State> {
    static displayName = 'PasswordGame';
    constructor(props: Props) {
        super(props);

        this.state = {
            password: ''
        };
    }

    onJoinClick(event: React.MouseEvent<HTMLButtonElement>) {
        event.preventDefault();

        if(!this.props.passwordGame) {
            return;
        }
        if(this.props.passwordJoinType === 'join') {
            this.props.socket?.emit('joingame', this.props.passwordGame.id, this.state.password);
        } else if(this.props.passwordJoinType === 'watch') {
            this.props.socket?.emit('watchgame', this.props.passwordGame?.id, this.state.password);
        }
    }

    onCancelClick(event: React.MouseEvent<HTMLButtonElement>) {
        this.props.cancelPasswordJoin();

        event.preventDefault();
    }

    onPasswordChange(event: React.ChangeEvent<HTMLInputElement>) {
        this.setState({ password: event.target.value });
    }

    render() {
        if(!this.props.passwordGame) {
            return null;
        }

        return (
            <div>
                <Panel title={ this.props.passwordGame.name }>
                    <div>
                        <h3><label htmlFor='joinPassword'>Enter the password</label></h3>
                    </div>
                    <div className='game-password'>
                        <input id='joinPassword' className='form-control' type='password' onChange={ this.onPasswordChange.bind(this) } value={ this.state.password } />
                    </div>
                    { this.props.passwordError ?
                        <div>
                            <AlertPanel type='error' message={ this.props.passwordError } />
                        </div>
                        : null }
                    <div>
                        <div className='btn-group'>
                            <button className='btn btn-primary' onClick={ this.onJoinClick.bind(this) }>{ this.props.passwordJoinType === 'join' ? 'Join' : 'Watch' }</button>
                            <button className='btn btn-primary' onClick={ this.onCancelClick.bind(this) }>Cancel</button>
                        </div>
                    </div>
                </Panel>
            </div>);
    }
}

function mapStateToProps(state: RootState) {
    return {
        passwordError: state.lobby.passwordError,
        passwordGame: state.lobby.passwordGame,
        passwordJoinType: state.lobby.passwordJoinType,
        socket: state.lobby.socket
    };
}

export default connect<ReturnType<typeof mapStateToProps>, typeof actions, OwnProps>(mapStateToProps, actions)(PasswordGame);
