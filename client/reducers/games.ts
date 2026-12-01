import type { GamesState } from './state';
import type { AppAction } from './actions';
function games(state: GamesState = {}, action: AppAction): GamesState {
    switch(action.type) {
        case 'GAME_SOCKET_CONNECTED':
            return Object.assign({}, state, {
                socket: action.socket,
                connecting: false,
                connected: true
            });
        case 'GAME_SOCKET_CONNECTING':
            return Object.assign({}, state, {
                connecting: true,
                connected: false,
                gameHost: action.host,
                socket: action.socket
            });
        case 'GAME_SOCKET_CONNECT_FAILED':
            return Object.assign({}, state, {
                connecting: false,
                connected: false,
                gameHost: undefined
            });
        case 'GAME_SOCKET_DISCONNECTED':
            return Object.assign({}, state, {
                connecting: false,
                connected: false
            });
        case 'GAME_SOCKET_RECONNECTING':
            return Object.assign({}, state, {
                connecting: true,
                connected: false
            });
        case 'GAME_SOCKET_RECONNECTED':
            return Object.assign({}, state, {
                connecting: false,
                connected: true
            });
        case 'GAME_SOCKET_CLOSED':
            return Object.assign({}, state, {
                connected: false,
                connecting: false,
                gameHost: undefined,
                socket: undefined
            });
        case 'HANDOFF_RECEIVED': {
            const newState = Object.assign({}, state, {
                gameId: action.details.gameId
            });

            return newState;
        }
        default:
            return state;
    }
}

export default games;
