import React, {StrictMode} from 'react';
import {render} from '@testing-library/react';
import {Provider} from 'react-redux';
import Application from './Application';
import {createAppStore} from './configureStore.base';
import * as actions from './actions';
jest.mock('./Router', () => ({__esModule:true, default: class {
    resolvePath() {
        return null;
    }
}}));
jest.mock('./Components/Site/NavBar', () => ({__esModule:true,default:()=>null}));
jest.mock('jquery', () => {
    const handlers = new Set<unknown>();
    const api = {on:jest.fn((_event: string,callback: unknown)=>handlers.add(callback)),off:jest.fn((_event: string,callback: unknown)=>handlers.delete(callback))};
    return {__esModule:true,default:Object.assign(()=>api,{handlers,api})};
});
jest.mock('./actions', () => {
    const original = jest.requireActual<typeof import('./actions')>('./actions');
    const action = ()=>({type:'SOCKET_MESSAGE_SENT',message:'test'});
    return {...original,loadCards:jest.fn(action),loadPacks:jest.fn(action),loadRestrictedList:jest.fn(action),connectLobby:jest.fn(action),authenticate:jest.fn(action),setAuthTokens:jest.fn(original.setAuthTokens)};
});
import $ from 'jquery';
test('replayed application mounts remove their exact AJAX listener and reject malformed persisted tokens', () => {
    localStorage.setItem('token','token');localStorage.setItem('refreshToken','{"token":123}');
    const store = createAppStore();const {unmount} = render(<StrictMode><Provider store={ store }><Application/></Provider></StrictMode>);
    const adapter = $ as typeof $ & {handlers:Set<unknown>;api:{on:jest.Mock<unknown, [string, unknown]>;off:jest.Mock<unknown, [string, unknown]>}};
    expect(adapter.handlers.size).toBe(1);expect(actions.authenticate).not.toHaveBeenCalled();
    unmount();expect(adapter.handlers.size).toBe(0);expect(adapter.api.off.mock.calls[0][1]).toBe(adapter.api.on.mock.calls[0][1]);
    localStorage.clear();
});
