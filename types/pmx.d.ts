// Installed PMX dispatches one- and two-argument callbacks by function.length.
// Its optional command payload crosses process IPC and must be checked at use.
declare module 'pmx' {
    export type Reply = (response: object) => void;
    export type SimpleAction = (reply: Reply) => void;
    export type ParameterAction = (parameter: unknown, reply: Reply) => void;
    export function action(name: string, handler: SimpleAction): unknown;
    export function action(name: string, handler: ParameterAction): unknown;
}
