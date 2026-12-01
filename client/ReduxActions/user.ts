import type { AppAction } from '../reducers/actions';
import type { ApiRequest } from './types';
import type { UserDetails } from '../contracts/data';
import type { ProfileWrite } from '../contracts/api';
export function loadActiveSessions(user: Pick<UserDetails, 'username'>): ApiRequest {
    return {
        types: ['REQUEST_SESSIONS', 'RECEIVE_SESSIONS'],
        shouldCallAPI: () => true,
        APIParams: {
            cache: false,
            url: `/api/account/${user.username}/sessions`
        }
    };
}

export function removeSession(username: string, sessionId: string): ApiRequest {
    return {
        types: ['REMOVE_SESSION', 'SESSION_REMOVED'],
        shouldCallAPI: () => true,
        APIParams: {
            type: 'DELETE',
            url: `/api/account/${username}/sessions/${sessionId}`
        }
    };
}

export function loadBlockList(user: Pick<UserDetails, 'username'>): ApiRequest {
    return {
        types: ['REQUEST_BLOCKLIST', 'RECEIVE_BLOCKLIST'],
        shouldCallAPI: () => true,
        APIParams: {
            cache: false,
            url: `/api/account/${user.username}/blocklist`
        }
    };
}

export function addBlockListEntry(user: Pick<UserDetails, 'username'>, username: string): ApiRequest {
    return {
        types: ['ADD_BLOCKLIST', 'BLOCKLIST_ADDED'],
        shouldCallAPI: () => true,
        APIParams: {
            url: `/api/account/${user.username}/blocklist`,
            type: 'POST',
            data: JSON.stringify({ username: username })
        }
    };
}

export function removeBlockListEntry(user: Pick<UserDetails, 'username'>, username: string): ApiRequest {
    return {
        types: ['DELETE_BLOCKLIST', 'BLOCKLIST_DELETED'],
        shouldCallAPI: () => true,
        APIParams: {
            url: `/api/account/${user.username}/blocklist/${username}`,
            type: 'DELETE'
        }
    };
}

export function clearBlockListStatus(): AppAction {
    return {
        type: 'CLEAR_BLOCKLIST_STATUS'
    };
}

export function clearSessionStatus(): AppAction {
    return {
        type: 'CLEAR_SESSION_STATUS'
    };
}

export function saveProfile(username: string, details: ProfileWrite): ApiRequest {
    return {
        types: ['SAVE_PROFILE', 'PROFILE_SAVED'],
        shouldCallAPI: () => true,
        APIParams: {
            url: `/api/account/${username}`,
            type: 'PUT',
            data: JSON.stringify({ data: details })
        }
    };
}

export function clearProfileStatus(): AppAction {
    return {
        type: 'CLEAR_PROFILE_STATUS'
    };
}
