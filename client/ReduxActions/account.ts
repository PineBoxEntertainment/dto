import type { AppAction } from '../reducers/actions';
import type { ApiRequest, AppThunk } from './types';
import type { Credentials } from '../contracts/api';
import type { RefreshToken } from '../contracts/data';
import { connectLobby, authenticateSocket } from './socket';
import { closeClientSocket } from './transport';
import { closeGameSocket } from './game';

export function registerAccount(user: Credentials & { email: string; enableGravatar: boolean }): ApiRequest {
    return {
        types: ['REGISTER_ACCOUNT', 'ACCOUNT_REGISTERED'],
        shouldCallAPI: () => true,
        APIParams: {
            url: '/api/account/register',
            type: 'POST',
            data: JSON.stringify({ username: user.username, password: user.password, email: user.email, enableGravatar: user.enableGravatar }),
            contentType: 'application/json'
        }
    };
}

export function loginAccount(auth: Credentials): ApiRequest {
    return {
        types: ['LOGIN_ACCOUNT', 'ACCOUNT_LOGGEDIN'],
        shouldCallAPI: () => true,
        APIParams: {
            url: '/api/account/login',
            type: 'POST',
            data: JSON.stringify({ username: auth.username, password: auth.password }),
            contentType: 'application/json'
        },
        skipAuth: true
    };
}

export function logoutAccount(tokenId: string): ApiRequest {
    return {
        types: ['LOGOUT_ACCOUNT', 'ACCOUNT_LOGGEDOUT'],
        shouldCallAPI: () => true,
        APIParams: {
            url: '/api/account/logout',
            type: 'POST',
            data: JSON.stringify({ tokenId: tokenId }),
            contentType: 'application/json'
        }
    };
}

export function logout(): AppThunk<Promise<void>> {
    return async (dispatch, getState) => {
        const state = getState();

        if(!state.auth.refreshToken) {
            return;
        }

        if(state.lobby.socket) {
            state.lobby.socket.closing = true;
            closeClientSocket(state.lobby.socket);
        }

        dispatch(closeGameSocket());
        await dispatch(logoutAccount(state.auth.refreshToken.id));
        dispatch(connectLobby());
    };
}

export function forgotPassword(details: { username: string; captcha: string }): ApiRequest {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');

    return {
        types: ['FORGOTPASSWORD_ACCOUNT', 'ACCOUNT_FORGOTPASSWORD'],
        shouldCallAPI: () => true,
        APIParams: {
            url: '/api/account/password-reset',
            type: 'POST',
            data: JSON.stringify({ username: details.username, captcha: details.captcha }),
            contentType: 'application/json'
        }
    };
}

export function resetPassword(details: { id: string; token: string; newPassword: string }): ApiRequest {
    return {
        types: ['RESETPASSWORD_ACCOUNT', 'ACCOUNT_PASSWORDRESET'],
        shouldCallAPI: () => true,
        APIParams: {
            url: '/api/account/password-reset-finish',
            type: 'POST',
            data: JSON.stringify({ id: details.id, token: details.token, newPassword: details.newPassword }),
            contentType: 'application/json'
        }
    };
}

export function activateAccount(details: { id: string; token: string }): ApiRequest {
    return {
        types: ['ACTIVATE_ACCOUNT', 'ACCOUNT_ACTIVATED'],
        shouldCallAPI: () => true,
        APIParams: {
            url: '/api/account/activate',
            type: 'POST',
            data: JSON.stringify({ id: details.id, token: details.token }),
            contentType: 'application/json'
        }
    };
}

export function setAuthTokens(token: string, refreshToken?: RefreshToken): AppAction {
    return {
        type: 'SET_AUTH_TOKENS',
        token: token,
        refreshToken: refreshToken
    };
}

export function verifyAuthentication(): ApiRequest {
    return {
        types: ['ACCOUNT_VERIFY_AUTH', 'ACCOUNT_AUTH_VERIFIED'],
        shouldCallAPI: () => true,
        APIParams: {
            url: '/api/account/checkauth',
            type: 'POST'
        }
    };
}

export function authenticate(): AppThunk<Promise<void>> {
    return async (dispatch, getState) => {
        await dispatch(verifyAuthentication());
        if(getState().api.ACCOUNT_VERIFY_AUTH?.success) {
            dispatch(authenticateSocket());
        }
    };
}

export function updateAvatar(user: string): ApiRequest {
    return {
        types: ['ACCOUNT_UPDATE_AVATAR', 'ACCOUNT_AVATAR_UPDATE'],
        shouldCallAPI: () => true,
        APIParams: {
            url: `/api/account/${user}/updateavatar`,
            type: 'POST'
        }
    };
}

export function clearLinkStatus(): AppAction {
    return {
        type: 'CLEAR_LINK_STATUS'
    };
}
