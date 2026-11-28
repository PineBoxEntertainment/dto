// Only the installed reducer boundary is used by converted modules in milestone 3.
// Toast rendering/actions are replaced in the React compatibility batch.
declare module 'react-redux-toastr' {
    export interface ToastrState {
        toastrs: { id: string; type?: string; [option: string]: unknown }[];
        confirm?: { id: string; show: boolean; message: unknown; options: Record<string, unknown> } | null;
    }
    export const reducer: import('redux').Reducer<ToastrState, import('redux').Action<string>>;
    export const toastr: { confirm(message: string, options: { onOk: () => void }): void; error(message: string): void };
}
