import { connect as reduxConnect } from 'react-redux';
import type { RootState } from '../reducers';
import type { AppDispatch, AppThunk, ApiRequest } from './types';
import type { AppAction } from '../reducers/actions';

export type BoundActions<Creators> = { [Key in keyof Creators]: Creators[Key] extends (...args: infer Args) => infer Result
    ? (...args: Args) => Result extends AppThunk<infer Value> ? Value
        : Result extends ApiRequest ? Promise<void> : Result : never };

// React Redux resolves thunk returns, but cannot infer our API middleware's
// request-to-Promise transformation. Bind through the actual store dispatch.
export function connect<StateProps, Creators extends object, OwnProps = object>(
    state: (state: RootState, own: OwnProps) => StateProps, creators?: Creators
) {
    const bind = (dispatch: AppDispatch): BoundActions<Creators> => Object.fromEntries(
        Object.entries(creators || {}).map(([key, creator]) => [key, (...args: unknown[]) => {
            const action = (creator as (...args: unknown[]) => AppAction | ApiRequest | AppThunk<unknown>)(...args);
            return typeof action === 'function' ? dispatch(action) : 'APIParams' in action ? dispatch(action) : dispatch(action);
        }])
    ) as BoundActions<Creators>;
    return reduxConnect<StateProps, BoundActions<Creators>, OwnProps, RootState>(state, bind);
}
