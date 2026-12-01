// Operations used by the installed jQuery/validation/Bootstrap adapters.
declare module 'jquery' {
    export interface Validator { destroy(): void }
    export interface JQuery {
        validate(): Validator;
        valid(): boolean;
        modal(action: 'show' | 'hide'): this;
        popover(action?: 'destroy'): this;
        on(event: 'ajaxError.townsquare', callback: (event: Event, xhr: {status: number}) => void): this;
        off(event: 'ajaxError.townsquare', callback: (event: Event, xhr: {status: number}) => void): this;
        on(event: string, callback: (event: Event) => void): this;
        off(event: string, callback: (event: Event) => void): this;
        scrollTop(): number;
        scrollTop(value: number): this;
        closest(selector: string): JQuery;
        addClass(name: string): this;
        removeClass(name: string): this;
    }
    interface JQueryStatic {
        (target: string | Element | Document | Window): JQuery;
        ajax(url: string, options?: import('../ReduxActions/types').ApiParams): PromiseLike<unknown>;
        validator: { setDefaults(options: {highlight: (element: Element) => void; unhighlight: (element: Element) => void}): void; unobtrusive: { parse(form: Element): void } };
    }
    const jquery: JQueryStatic;
    export default jquery;
}
