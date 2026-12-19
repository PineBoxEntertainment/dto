import type { AppAction } from '../reducers/actions';
import type { ApiRequest } from './types';
import type { LobbyMessage, UserSummary } from '../contracts/data';
export function receiveUsers(users: UserSummary[]): AppAction {
    return {
        type: 'LOBBY_MESSAGE_RECEIVED', message: 'users', args: [users]
    };
}

export function receiveLobbyMessage(message: LobbyMessage): AppAction {
    return {
        type: 'LOBBY_MESSAGE_RECEIVED', message: 'lobbychat', args: [message]
    };
}

export function receiveLobbyMessages(messages: LobbyMessage[]): AppAction {
    return {
        type: 'LOBBY_MESSAGE_RECEIVED', message: 'lobbymessages', args: [messages]
    };
}

export function removeLobbyMessage(messageId: string): ApiRequest {
    return {
        types: ['REMOVE_MESSAGE', 'MESSAGE_REMOVED'],
        shouldCallAPI: () => true,
        APIParams: {
            url: `/api/messages/${messageId}`,
            cache: false,
            type: 'DELETE'
        }
    };
}

export function clearChatStatus(): AppAction {
    return {
        type: 'CLEAR_CHAT_STATUS'
    };
}
