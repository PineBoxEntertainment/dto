import type { RootState } from '../../reducers';
import type { BoundActions } from '../../ReduxActions/connect';
import TimedComponent from '../../Components/Site/TimedComponent';
import React from 'react';
import { connect } from '../../ReduxActions/connect';
import $ from 'jquery';

import NewGame from './NewGame';
import GameList from './GameList';
import PendingGame from './PendingGame';
import PasswordGame from './PasswordGame';
import AlertPanel from '../Site/AlertPanel';
import Panel from '../Site/Panel';
import Modal from '../Site/Modal';
import Checkbox from '../Form/Checkbox';

import * as actions from '../../actions';

import { readGameFilter } from './filters';
import type { GameFilter } from './filters';
const GameState = { None: 0, NewGame: 1, PendingGame: 2, PasswordedGame: 3, Started: 4 } as const;
type OwnProps = object;
type State = { filter: GameFilter; quickJoin?: boolean; errorMessage?: string };
type Props = ReturnType<typeof mapStateToProps> & BoundActions<typeof actions>;
class GameLobby extends TimedComponent<Props, State> {
    static displayName = 'GameLobby';
    state: State = { filter: readGameFilter(localStorage.getItem('gameFilter')) };
    componentDidMount() {
        $('#pendingGameModal').on('hide.bs.modal', this.onModalHidden);
        if(window.Notification && Notification.permission !== 'granted') {
            void Notification.requestPermission().catch(() => {});
        }
    }
    componentDidUpdate(previous: Props) {
        if(previous.currentGame === this.props.currentGame && previous.newGame === this.props.newGame && previous.passwordGame === this.props.passwordGame) {
            return;
        }
        if(this.currentState(this.props) === GameState.Started || this.currentState(this.props) === GameState.None) {
            $('#pendingGameModal').modal('hide');
        } else {
            $('#pendingGameModal').modal('show');
        }
    }
    componentWillUnmount() {
        $('#pendingGameModal').off('hide.bs.modal', this.onModalHidden);
        super.componentWillUnmount();
    }
    private currentState(props: Props): number {
        if(props.passwordGame) {
            return GameState.PasswordedGame;
        }
        if(props.currentGame?.started) {
            return GameState.Started;
        }
        if(props.currentGame) {
            return GameState.PendingGame;
        }
        return props.newGame && props.user ? GameState.NewGame : GameState.None;
    }
    private startNewGame() {
        if(!this.props.user) {
            this.setState({ errorMessage: 'Please login before trying to start a new game' }); return;
        }
        this.props.startNewGame();
    }
    onNewGameClick = (event: React.MouseEvent<HTMLButtonElement>) => {
        event.preventDefault(); this.setState({ quickJoin: false }); this.startNewGame();
    };
    onQuickJoinClick = (event: React.MouseEvent<HTMLButtonElement>) => {
        event.preventDefault(); this.setState({ quickJoin: true }); this.startNewGame();
    };
    private onModalHidden = (event: Event) => {
        if(!(event.target instanceof Element) || event.target.id !== 'pendingGameModal') {
            return;
        }
        switch(this.currentState(this.props)) {
            case GameState.NewGame: this.props.cancelNewGame(); break;
            case GameState.PasswordedGame: this.props.cancelPasswordJoin(); break;
            case GameState.PendingGame: this.props.leaveGame(); break;
        }
    };
    onCheckboxChange(field: keyof GameFilter, event: React.ChangeEvent<HTMLInputElement>) {
        const filter = { ...this.state.filter, [field]: event.currentTarget.checked };
        this.setState({ filter }); localStorage.setItem('gameFilter', JSON.stringify(filter));
    }

    render() {
        const modalProps = {
            id: 'pendingGameModal',
            className: 'settings-popup row',
            bodyClassName: 'col-xs-12',
            title: ''
        };
        let modalBody = null;

        switch(this.currentState(this.props)) {
            case GameState.None:
            default:
                break;
            case GameState.NewGame:
                modalProps.title = 'Game Options';
                modalBody = <NewGame defaultGameName={ (this.props.user?.username || '') + '\'s game' } quickJoin={ this.state.quickJoin } />;
                break;
            case GameState.PendingGame:
                modalProps.title = this.props.currentGame ? this.props.currentGame.name : '';
                modalBody = this.props.currentGame ? <PendingGame /> : null;
                break;
            case GameState.PasswordedGame:
                modalProps.title = 'Password Required';
                modalBody = <PasswordGame />;
                break;
        }

        return (
            <div className='full-height'>
                <div className='col-md-offset-2 col-md-8 full-height'>
                    { this.props.bannerNotice ? <AlertPanel type='error' message={ this.props.bannerNotice } /> : null }
                    { this.state.errorMessage ? <AlertPanel type='error' message={ this.state.errorMessage } /> : null }
                    <Panel title='Current Games'>
                        <div className='col-xs-12 game-controls'>
                            <div className='col-xs-3 join-buttons'>
                                <button className='btn btn-primary' onClick={ this.onNewGameClick } disabled={ !!this.props.currentGame || !this.props.user }>New Game</button>
                                <button className='btn btn-primary' onClick={ this.onQuickJoinClick } disabled={ !!this.props.currentGame || !this.props.user }>Quick Join</button>                            </div>
                            <div className='col-xs-9 game-filter'>
                                <Panel type='tertiary'>
                                    <Checkbox name='beginner' label='Beginner' fieldClass='col-xs-4' noGroup onChange={ this.onCheckboxChange.bind(this, 'beginner') } checked={ this.state.filter['beginner'] } />
                                    <Checkbox name='casual' label='Casual' fieldClass='col-xs-4' noGroup onChange={ this.onCheckboxChange.bind(this, 'casual') } checked={ this.state.filter['casual'] } />
                                    <Checkbox name='competitive' label='Competitive' fieldClass='col-xs-4' noGroup onChange={ this.onCheckboxChange.bind(this, 'competitive') } checked={ this.state.filter['competitive'] } />
                                    <Checkbox name='solo' label='Solo' fieldClass='col-xs-4' noGroup onChange={ this.onCheckboxChange.bind(this, 'solo') } checked={ this.state.filter['solo'] } />
                                    <Checkbox name='showOnlyNewGames' label='Only show new games' fieldClass='col-xs-6' noGroup onChange={ this.onCheckboxChange.bind(this, 'showOnlyNewGames') } checked={ this.state.filter['showOnlyNewGames'] } />
                                </Panel>
                            </div>
                        </div>
                        <div className='col-xs-12'>
                            { this.props.games.length === 0 ? <AlertPanel type='info' message='No games are currently in progress.' /> : <GameList games={ this.props.games } gameFilter={ this.state.filter } /> }
                        </div>
                    </Panel>
                </div>
                <Modal { ...modalProps }>
                    { modalBody }
                </Modal>
            </div>);
    }
}

function mapStateToProps(state: RootState) {
    return {
        bannerNotice: state.lobby.notice,
        currentGame: state.lobby.currentGame,
        games: state.lobby.games,
        newGame: state.lobby.newGame,
        passwordGame: state.lobby.passwordGame,
        socket: state.lobby.socket,
        user: state.account.user
    };
}

export default connect<ReturnType<typeof mapStateToProps>, typeof actions, OwnProps>(mapStateToProps, actions)(GameLobby);
