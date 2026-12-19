import type { AppAction } from '../reducers/actions';
import type { ContextMenuItem } from '../reducers/state';
export function navigate(path: string, search?: string): AppAction {
    return {
        type: 'NAVIGATE',
        newPath: path,
        search: search
    };
}

export function setUrl(path: string): AppAction {
    return {
        type: 'SET_URL',
        path: path
    };
}

export function setContextMenu(menu: ContextMenuItem[]): AppAction {
    return {
        type: 'SET_CONTEXT_MENU',
        menu: menu
    };
}

export function receiveBannerNotice(notice: string): AppAction {
    return {
        type: 'LOBBY_MESSAGE_RECEIVED', message: 'banner', args: [notice]
    };
}
