import type { NavigationState } from './state';
import type { AppAction } from './actions';
function navigate(newPath: string, search?: string): NavigationState {
    try {
        window.history.pushState({}, '', newPath + (search || ''));
        return { path: newPath, search: search };
    } catch(err) {
        return {};
    }
}

export default function(state: NavigationState = {}, action: AppAction): NavigationState {
    switch(action.type) {
        case 'NAVIGATE':
            state = navigate(action.newPath, action.search);
            break;
        case 'SET_CONTEXT_MENU':
            state = Object.assign({}, state, {
                context: action.menu
            });
            break;
        case 'SET_URL':
            history.replaceState({}, '', action.path);
            break;
    }

    return state;
}
