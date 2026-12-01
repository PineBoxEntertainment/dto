import type { AppAction } from '../reducers/actions';
import type { ApiRequest, AppThunk } from './types';
import type { AdminUser } from '../reducers/state';
export function findUser(username: string): ApiRequest {
    return {
        types: ['REQUEST_FINDUSER', 'RECEIVE_FINDUSER'],
        shouldCallAPI: () => true,
        APIParams: { url: `/api/user/${username}`, cache: false }
    };
}

export function clearUserSessions(username: string): AppThunk {
    return (dispatch, getState) => {
        const socket = getState().lobby.socket;

        if(!socket) {
            return;
        }

        socket.emit('clearsessions', username);
    };
}

export function saveUser(user: AdminUser): ApiRequest {
    return {
        types: ['SAVE_USER', 'USER_SAVED'],
        shouldCallAPI: () => true,
        APIParams: {
            url: `/api/user/${user.username}`,
            cache: false,
            type: 'PUT',
            data: JSON.stringify({ userToChange: user })
        }
    };
}

export function clearUserStatus(): AppAction {
    return {
        type: 'CLEAR_USER_STATUS'
    };
}
