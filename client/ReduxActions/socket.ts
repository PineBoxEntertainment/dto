import type { AppAction, LobbyAction, LobbyPayloads } from '../reducers/actions';
import type { ClientEventArguments, GameCommandArguments, ClientSocket, Handoff, GameNodeStatus } from '../contracts/socket';
import type { AppThunk } from './types';
import { ownConnection, closeClientSocket } from './transport';
import io from 'socket.io-client';

import version from '../version';
import * as actions from '../actions';

export function socketMessageSent(message: string): AppAction {
    return {
        type: 'SOCKET_MESSAGE_SENT',
        message: message
    };
}

export function sendSocketMessage(...args: ClientEventArguments): AppThunk {
    return (dispatch, getState) => {
        const state = getState();

        state.lobby.socket?.emit(...args);

        return dispatch(socketMessageSent(args[0]));
    };
}

export function sendGameMessage(...args: GameCommandArguments): AppThunk {
    return (dispatch, getState) => {
        const state = getState();

        if(state.games.socket) {
            state.games.socket.emit('game', ...args);
        }

        return dispatch(socketMessageSent(args[0]));
    };
}

export function lobbyConnecting(socket: ClientSocket): AppAction {
    return {
        type: 'LOBBY_CONNECTING',
        socket: socket
    };
}

export function lobbyConnected(): AppAction {
    return {
        type: 'LOBBY_CONNECTED'
    };
}

export function lobbyDisconnected(): AppAction {
    return {
        type: 'LOBBY_DISCONNECTED'
    };
}

export function lobbyReconnecting(): AppAction {
    return {
        type: 'LOBBY_RECONNECTING'
    };
}

export function lobbyMessageReceived<Message extends keyof LobbyPayloads>(message: Message, ...args: LobbyPayloads[Message]): LobbyAction {
    return {
        type: 'LOBBY_MESSAGE_RECEIVED',
        message: message,
        args
    } as LobbyAction;
}

export function authenticateSocket(): AppThunk {
    return (dispatch, getState) => {
        const state = getState();

        if(state.lobby.socket && state.auth.token) {
            state.lobby.socket.emit('authenticate', state.auth.token);
        }
    };
}

export function handoff(details: Handoff): AppAction {
    return {
        type: 'HANDOFF_RECEIVED',
        details: details
    };
}

export function handoffReceived(details: Handoff): AppThunk {
    return (dispatch, getState) => {
        let url = details.protocol + '://' + details.address;
        const standardPorts = [80, 443];
        const state = getState();
        if(details.port && !standardPorts.some(p => p === Number(details.port))) {
            url += ':' + details.port;
        }
        if(state.games.socket && state.games.gameId === details.gameId && state.games.gameHost === url + '/' + details.name &&
            (state.games.connected || state.games.connecting)) {
            dispatch(actions.setAuthTokens(details.authToken, state.auth.refreshToken));
            return;
        }

        dispatch(handoff(details));

        dispatch(actions.setAuthTokens(details.authToken, state.auth.refreshToken));

        if(state.games.socket && state.games.gameId !== details.gameId) {
            dispatch(actions.closeGameSocket());
        }

        dispatch(actions.connectGameSocket(url, details.name));
    };
}

export function nodeStatusReceived(status: GameNodeStatus[]): AppAction {
    return {
        type: 'NODE_STATUS_RECEIVED',
        status: status
    };
}

export function connectLobby(): AppThunk {
    return (dispatch, getState) => {
        let state = getState();

        closeClientSocket(state.lobby.socket);
        const socket = io.connect(window.location.origin, {
            reconnection: true,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 5000,
            reconnectionAttempts: Infinity,
            forceNew: true,
            query: { ...(state.auth.token ? { token: state.auth.token } : {}), version: version.releaseDate }
        });

        const connection = ownConnection(socket);
        dispatch(lobbyConnecting(socket));

        connection.on('connect', () => {
            dispatch(lobbyConnected());
        });

        connection.on('disconnect', () => {
            dispatch(lobbyDisconnected());
        });

        connection.onManager('reconnect_attempt', () => {
            dispatch(lobbyReconnecting());
        });
        connection.onManager('reconnect', () => {
            dispatch(lobbyConnected());
        });

        connection.on('newgame', games => {
            dispatch(lobbyMessageReceived('newgame', games));
        });

        connection.on('removegame', games => {
            dispatch(lobbyMessageReceived('removegame', games));
        });

        connection.on('updategame', games => {
            dispatch(lobbyMessageReceived('updategame', games));
        });

        connection.on('games', games => {
            dispatch(lobbyMessageReceived('games', games));
        });

        connection.on('users', users => {
            dispatch(lobbyMessageReceived('users', users));
        });

        connection.on('newuser', user => {
            dispatch(lobbyMessageReceived('newuser', user));
        });

        connection.on('userleft', user => {
            dispatch(lobbyMessageReceived('userleft', user));
        });

        connection.on('passworderror', message => {
            dispatch(lobbyMessageReceived('passworderror', message));
        });

        connection.on('lobbychat', message => {
            dispatch(lobbyMessageReceived('lobbychat', message));
        });

        connection.on('nochat', () => {
            dispatch(lobbyMessageReceived('nochat'));
        });

        connection.on('lobbymessages', messages => {
            dispatch(lobbyMessageReceived('lobbymessages', messages));
        });

        connection.on('banner', notice => {
            dispatch(lobbyMessageReceived('banner', notice));
        });

        connection.on('motd', motd => {
            dispatch(lobbyMessageReceived('motd', motd));
        });

        connection.on('gamestate', game => {
            state = getState();
            dispatch(lobbyMessageReceived('gamestate', game, state.account.user ? state.account.user.username : undefined));
        });

        connection.on('cleargamestate', () => {
            dispatch(lobbyMessageReceived('cleargamestate'));
        });

        connection.on('handoff', handoff => {
            dispatch(handoffReceived(handoff));
        });

        connection.on('authfailed', () => {
            dispatch(actions.authenticate());
        });

        connection.on('nodestatus', status => {
            dispatch(nodeStatusReceived(status));
        });

        connection.on('removemessage', messageId => {
            dispatch(lobbyMessageReceived('removemessage', messageId));
        });
    };
}
