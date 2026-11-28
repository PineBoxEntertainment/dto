// Installed React Redux 5 connect boundary. Middleware-bound creators retain
// their thunk/API return types. The package upgrade is milestone 5.1.
declare module 'react-redux' {
    export const Provider: import('react').ComponentType<{ store: import('../configureStore.base').AppStore; children?: import('react').ReactNode }>;
    export type BoundActions<Creators> = { [Key in keyof Creators]: Creators[Key] extends (...args: infer Args) => infer Result
        ? (...args: Args) => Result extends import('../ReduxActions/types').AppThunk<infer Value> ? Value
            : Result extends import('../ReduxActions/types').ApiRequest ? Promise<void> : Result : never };
    export function connect<StateProps, Creators extends object, OwnProps = object>(
        state: (state: import('../reducers').RootState, own: OwnProps) => StateProps,
        actions?: Creators
    ): (component: import('react').ComponentType<StateProps & BoundActions<Creators> & OwnProps>) => import('react').ComponentType<OwnProps>;
}
