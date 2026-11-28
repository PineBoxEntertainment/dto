import type { AppAction } from '../reducers/actions';
import type { AppThunk } from './types';
import type { GameState, GameSummary } from '../contracts/game';
import type { ClientSocket } from '../contracts/socket';
import { ownConnection, closeClientSocket } from './transport';
import io from 'socket.io-client';

import * as actions from '../actions';

export function receiveGames(games: GameSummary[]): AppAction {
    return {
        type: 'LOBBY_MESSAGE_RECEIVED', message: 'games', args: [games]
    };
}

export function startNewGame(): AppAction {
    return {
        type: 'START_NEWGAME'
    };
}

export function cancelNewGame(): AppAction {
    return {
        type: 'CANCEL_NEWGAME'
    };
}

export function receiveGameState(game: GameState | undefined, username?: string): AppThunk {
    return (dispatch, getState) => {
        const state = getState();
        const user = state.account.user;
        const previousGameState = state.lobby.currentGame;

        if(user) {
            const currentTimer = timerFor(game, user.username);
            const previousTimer = timerFor(previousGameState, user.username);
            if(currentTimer && !previousTimer && user.settings.windowTimer !== 0 && game?.started) {
                const limit = game.players[user.username]?.timerSettings.windowTimer;
                if(typeof limit === 'number') {
                    dispatch(actions.startAbilityTimer(limit, currentTimer));
                }
            } else if(!currentTimer && previousTimer) {
                dispatch(actions.stopAbilityTimer());
            }
        }

        dispatch({
            type: 'LOBBY_MESSAGE_RECEIVED',
            message: 'gamestate',
            args: [game, username]
        });
    };
}

function timerFor(game: GameState | undefined, username: string) {
    return game?.started ? game.players[username]?.buttons?.find(button => button.timer) : undefined;
}

export function clearGameState(): AppAction {
    return {
        type: 'CLEAR_GAMESTATE'
    };
}

export function joinPasswordGame(game: GameSummary, type: 'join' | 'watch'): AppAction {
    return {
        type: 'JOIN_PASSWORD_GAME',
        game: game,
        joinType: type
    };
}

export function receivePasswordError(message: string): AppAction {
    return {
        type: 'LOBBY_MESSAGE_RECEIVED', message: 'passworderror', args: [message]
    };
}

export function cancelPasswordJoin(): AppAction {
    return {
        type: 'CANCEL_PASSWORD_JOIN'
    };
}

export function gameSocketConnecting(host: string, socket: ClientSocket): AppAction {
    return {
        type: 'GAME_SOCKET_CONNECTING',
        host: host,
        socket: socket
    };
}

export function gameSocketConnected(socket: ClientSocket): AppAction {
    return {
        type: 'GAME_SOCKET_CONNECTED',
        socket: socket
    };
}

export function gameSocketConnectError(): AppAction {
    return {
        type: 'GAME_SOCKET_CONNECT_ERROR'
    };
}

export function gameSocketDisconnected(): AppAction {
    return {
        type: 'GAME_SOCKET_DISCONNECTED'
    };
}

export function gameSocketReconnecting(): AppAction {
    return {
        type: 'GAME_SOCKET_RECONNECTING'
    };
}

export function gameSocketReconnected(): AppAction {
    return {
        type: 'GAME_SOCKET_RECONNECTED'
    };
}

export function gameSocketConnectFailed(): AppAction {
    return {
        type: 'GAME_SOCKET_CONNECT_FAILED'
    };
}

export function connectGameSocket(url: string, name: string): AppThunk {
    return (dispatch, getState) => {
        const state = getState();

        closeClientSocket(state.games.socket);
        const gameSocket = io.connect(url, {
            path: '/' + name + '/socket.io',
            reconnection: true,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 5000,
            reconnectionAttempts: 5,
            forceNew: true,
            query: state.auth.token ? { token: state.auth.token } : {}
        });

        const connection = ownConnection(gameSocket);
        dispatch(gameSocketConnecting(url + '/' + name, gameSocket));

        connection.on('connect', () => {
            dispatch(gameSocketConnected(gameSocket));
        });

        connection.on('connect_error', () => {
            getState().lobby.socket?.emit('connectfailed');

            dispatch(gameSocketConnectError());
        });

        connection.on('disconnect', () => {
            dispatch(gameSocketDisconnected());
        });

        connection.onManager('reconnect_attempt', () => {
            dispatch(gameSocketReconnecting());
        });

        connection.onManager('reconnect', () => {
            dispatch(gameSocketReconnected());
        });

        connection.onManager('reconnect_failed', () => {
            dispatch(gameSocketConnectFailed());
        });

        connection.on('gamestate', game => {
            dispatch(receiveGameState(game, getState().account.user?.username));
        });

        connection.on('cleargamestate', () => {
            dispatch(actions.stopAbilityTimer());
            dispatch(clearGameState());
        });
    };
}

export function gameSocketClosed(message?: string): AppAction {
    return {
        type: 'GAME_SOCKET_CLOSED',
        message: message
    };
}

export function gameSocketClose(): AppThunk {
    return (dispatch) => {
        return dispatch(closeGameSocket());
    };
}

export function closeGameSocket(): AppThunk {
    return (dispatch, getState) => {
        const state = getState();

        if(state.games.socket) {

            closeClientSocket(state.games.socket);
        }

        dispatch(actions.stopAbilityTimer());
        return dispatch(gameSocketClosed());
    };
}

export function gameStarting(): AppAction {
    return {
        type: 'GAME_STARTING'
    };
}

export function startGame(id: string): AppThunk {
    return (dispatch, getState) => {
        const state = getState();

        if(state.lobby.socket) {
            state.lobby.socket.emit('startgame', id);
        }

        return dispatch(gameStarting());
    };
}

export function leaveGame(): AppThunk {
    return (dispatch, getState) => {
        const state = getState();

        if(state.lobby.socket) {
            state.lobby.socket.emit('leavegame');
        }

        return dispatch(closeGameSocket());
    };
}
