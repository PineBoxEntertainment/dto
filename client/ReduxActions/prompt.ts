import type { AppAction } from '../reducers/actions';
import type { AppThunk } from './types';
import type { PromptButton } from '../contracts/game';
import { sendGameMessage } from './socket';

export function startAbilityTimer(timeLimit: number, timerProps: PromptButton): AppThunk {
    return dispatch => {
        const started = new Date();

        const handle = setTimeout(() => {
            dispatch(expireAbilityTimer(timerProps));
        }, timeLimit * 1000);

        dispatch({
            type: 'START_ABILITY_TIMER',
            startTime: started,
            limit: timeLimit,
            handle: handle
        });
    };
}

export function stopAbilityTimer(): AppAction {
    return {
        type: 'STOP_ABILITY_TIMER'
    };
}

export function expireAbilityTimer(timerProps: PromptButton): AppThunk {
    return dispatch => {
        dispatch(stopAbilityTimer());
        dispatch(sendGameMessage('menuButton', timerProps.arg, timerProps.method, timerProps.promptId));
    };
}
