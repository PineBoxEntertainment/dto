import { matchesFilter } from './filters';
import type { GameFilter } from './filters';
import type { GameSummary } from '../../contracts/game';
import type { RootState } from '../../reducers';
import type { BoundActions } from '../../ReduxActions/connect';
import TimedComponent from '../../Components/Site/TimedComponent';
import React from 'react';
import { connect } from '../../ReduxActions/connect';
import { toastr } from '../Site/Notifications';

import AlertPanel from '../Site/AlertPanel';
import Game from './Game';
import * as actions from '../../actions';

interface OwnProps { games: GameSummary[]; gameFilter: GameFilter }
type State = object;
type Props = ReturnType<typeof mapStateToProps> & BoundActions<typeof actions> & OwnProps;
class GameList extends TimedComponent<Props, State> {
    static displayName = 'GameList';
    joinGame(game: GameSummary) {
        if(!this.props.user) {
            toastr.error('Please login before trying to join a game');
            return;
        }

        if(game.needsPassword) {
            this.props.joinPasswordGame(game, 'join');
        } else {
            this.props.socket?.emit('joingame', game.id);
        }
    }

    canWatch(game: GameSummary) {
        return !this.props.currentGame && !!game.allowSpectators;
    }

    watchGame(game: GameSummary) {
        if(!this.props.user) {
            toastr.error('Please login before trying to watch a game');
            return;
        }

        if(game.needsPassword) {
            this.props.joinPasswordGame(game, 'watch');
        } else {
            this.props.socket?.emit('watchgame', game.id);
        }
    }

    removeGame(game: GameSummary) {
        this.props.socket?.emit('removegame', game.id);
    }

    canJoin(game: GameSummary) {
        if(this.props.currentGame || game.started || game.full) {
            return false;
        }

        return true;
    }

    getGames(games: GameSummary[]) {
        const gamesToReturn = [];

        for(const game of games) {
            if(!matchesFilter(game, this.props.gameFilter)) {
                continue;
            }

            const isAdmin = this.props.user && this.props.user.permissions.canManageGames;

            gamesToReturn.push((
                <Game key={ game.id }
                    game={ game }
                    showJoinButton={ this.canJoin(game) }
                    showWatchButton={ this.canWatch(game) }
                    onJoinGame={ this.joinGame.bind(this, game) }
                    onRemoveGame={ this.removeGame.bind(this, game) }
                    onWatchGame={ this.watchGame.bind(this, game) }
                    isAdmin={ isAdmin } />
            ));
        }

        return gamesToReturn;
    }

    render() {
        const gameList = this.getGames(this.props.games);

        if(gameList.length === 0) {
            return (<div className='game-list col-xs-12'>
                <AlertPanel type='info' message='There are no games matching the filters you have selected' />
            </div>);
        }

        return (
            <div className='game-list col-xs-12'>
                { gameList }
            </div>);
    }
}

function mapStateToProps(state: RootState) {
    return {
        currentGame: state.lobby.currentGame,
        socket: state.lobby.socket,
        user: state.account.user
    };
}

export default connect<ReturnType<typeof mapStateToProps>, typeof actions, OwnProps>(mapStateToProps, actions)(GameList);
