import $ from 'jquery';
import { navigate } from '../ReduxActions/misc';
import { setAuthTokens } from '../ReduxActions/account';
import { authenticateSocket } from '../ReduxActions/socket';
import type { RootState } from '../reducers';
import type { ApiRequest, ApiParams, AppDispatch } from '../ReduxActions/types';
import type { Middleware } from 'redux';
import { decodeSuccess, isRecord, readTokenResponse } from './responses';

const genericFailure = 'An error occured communicating with the server.  Please try again later.';
const rejectedResponse = 'An error occurred communicating with the server, please try again later.';

function errorStatus(error: unknown): number {
    return isRecord(error) && typeof error.status === 'number' ? error.status : 0;
}
function messageOf(value: unknown, fallback: string): string {
    if(typeof value === 'string') {
        return value;
    }
    return isRecord(value) && typeof value.message === 'string' ? value.message : fallback;
}
function isReduxAction(action: unknown): action is { type: string } {
    return isRecord(action) && typeof action.type === 'string';
}
function isApiRequest(action: unknown): action is ApiRequest {
    if(!isRecord(action) || !('types' in action)) {
        return false;
    }
    if(!Array.isArray(action.types) || action.types.length !== 2 || !action.types.every(type => typeof type === 'string')) {
        throw new Error('Expected an array of two string types.');
    }
    if(!isRecord(action.APIParams) || typeof action.APIParams.url !== 'string') {
        throw new Error('Expected API parameters with a URL.');
    }
    return true;
}

const callAPIMiddleware: Middleware<AppDispatch, RootState> = store => {
    // Redux 4 does not infer dispatch extensions supplied by sibling middleware.
    const dispatch = store.dispatch as AppDispatch;
    const getState = store.getState;
    return next => (action: unknown) => {
        if(!isApiRequest(action)) {
            if(!isReduxAction(action)) {
                throw new Error('Expected an action with a string type.');
            }
            return next(action);
        }
        return call(action);
    };

    async function call(action: ApiRequest): Promise<void> {
        const [requestType, successType] = action.types;
        dispatch({ type: requestType });
        if(action.shouldCallAPI && !action.shouldCallAPI(getState())) {
            return;
        }
        dispatch({ type: 'API_LOADING', request: requestType });
        const fail = (status: number, message: string) => {
            dispatch({ type: 'API_FAILURE', request: requestType, status, message });
        };
        // Each attempt owns its options; never mutate the descriptor or retain an old token.
        const params: ApiParams = { ...action.APIParams, contentType: 'application/json' };
        if(!action.skipAuth) {
            params.headers = { Authorization: `Bearer ${getState().auth.token}` };
        }
        let response: unknown;
        let status = 200;
        try {
            response = await $.ajax(params.url, params);
        } catch(error: unknown) {
            status = errorStatus(error);
            if(status === 401 && !action.skipAuth) {
                const refreshToken = getState().auth.refreshToken;
                let token: string | undefined;
                try {
                    const refreshed = await $.ajax('/api/account/token', {
                        url: '/api/account/token', contentType: 'application/json', type: 'POST',
                        data: JSON.stringify({ token: refreshToken })
                    });
                    token = readTokenResponse(refreshed);
                } catch(refreshError: unknown) {
                    fail(errorStatus(refreshError), genericFailure);
                    dispatch(navigate('/login'));
                    return;
                }
                if(!token) {
                    fail(401, 'Your session has expired. Please log in again.');
                    dispatch(navigate('/login'));
                    return;
                }
                dispatch(setAuthTokens(token, refreshToken));
                dispatch(authenticateSocket());
                params.headers = { Authorization: `Bearer ${token}` };
                try {
                    response = await $.ajax(params.url, params);
                } catch(retryError: unknown) {
                    status = errorStatus(retryError);
                }
            } else if(status === 400) {
                fail(status, messageOf(isRecord(error) ? error.responseJSON : undefined, rejectedResponse));
                return;
            }
        }
        if(!response) {
            // Preserve the existing loaded-then-failure transition for HTTP failures.
            dispatch({ type: 'API_LOADED', request: requestType, status, message: genericFailure });
            fail(status, genericFailure);
            return;
        }
        const success = decodeSuccess(successType, response);
        if(!success) {
            fail(200, messageOf(response, rejectedResponse));
            return;
        }
        dispatch(success);
        dispatch({ type: 'API_LOADED', request: requestType });
    }
};
export default callAPIMiddleware;
