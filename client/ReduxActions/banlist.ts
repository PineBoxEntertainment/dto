import type { AppAction } from '../reducers/actions';
import type { ApiRequest } from './types';
import type { BanlistEntry } from '../reducers/state';
export function fetchBanlist(): ApiRequest {
    return loadBanlist();
}

export function requestBanlist(): AppAction {
    return { type: 'REQUEST_BANLIST' };
}

export function receiveBanlist(banlist: BanlistEntry[]): AppAction {
    return { type: 'RECEIVE_BANLIST', response: { banlist } };
}

export function loadBanlist(): ApiRequest {
    const params = {};

    return {
        types: ['REQUEST_BANLIST', 'RECEIVE_BANLIST'],
        shouldCallAPI: () => true,
        APIParams: { url: '/api/banlist/', cache: false, data: params }
    };
}

export function addBanlist(ip: string): ApiRequest {
    return {
        types: ['ADD_BANLIST', 'BANLIST_ADDED'],
        shouldCallAPI: () => true,
        APIParams: {
            url: '/api/banlist',
            type: 'POST',
            data: JSON.stringify({ ip: ip })
        }
    };
}

export function deleteBanlist(id: string): ApiRequest {
    return {
        types: ['DELETE_BANLIST', 'BANLIST_DELETED'],
        shouldCallAPI: () => true,
        APIParams: {
            url: `/api/banlist/${id}`,
            type: 'DELETE'
        }
    };
}

export function clearbanlistStatus(): AppAction {
    return {
        type: 'CLEAR_BANLIST_STATUS'
    };
}
