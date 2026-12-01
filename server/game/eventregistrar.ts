type Handler = (...args: unknown[]) => unknown;
type MethodName<Context> = {
    [Name in keyof Context]: Context[Name] extends (...args: never[]) => unknown ? Name : never
}[keyof Context] & string;
interface RegistrarEmitter {
    on(name: string, handler: Handler): unknown;
    removeListener(name: string, handler: Handler): unknown;
}

/** Binds context methods and retains the exact listener identities for cleanup. */
class EventRegistrar<Context extends object> {
    events: { name: string; handler: Handler }[] = [];
    constructor(public game: RegistrarEmitter, public context: Context) {}

    register(events: (MethodName<Context> | Record<string, MethodName<Context>>)[]): void {
        this.registerRuntime(events);
    }

    registerRuntime(events: (string | Record<string, string>)[]): void {
        for(const event of events) {
            if(typeof event === 'string') {
                this.bindEvent(event);
            } else {
                for(const [eventName, methodName] of Object.entries(event)) {
                    this.bindEvent(eventName, methodName);
                }
            }
        }
    }

    registerEvent(eventName: MethodName<Context>): void;
    registerEvent(eventName: string, methodName: MethodName<Context>): void;
    registerEvent(eventName: string, methodName?: MethodName<Context>): void {
        this.bindEvent(eventName, methodName);
    }

    private bindEvent(eventName: string, methodName?: string): void {
        const method: unknown = Reflect.get(this.context, methodName || eventName);
        if(typeof method !== 'function') {
            throw new Error(`Cannot bind event handler for ${eventName}`);
        }
        // The unconverted engine emitter does not yet have a complete event
        // map. Erase argument types only after validating the context method;
        // register/registerEvent still restrict method names to actual methods.
        const boundHandler = (method as Handler).bind(this.context);
        this.game.on(eventName, boundHandler);
        this.events.push({ name: eventName, handler: boundHandler });
    }

    unregisterAll(): void {
        for(const event of this.events) {
            this.game.removeListener(event.name, event.handler);
        }
        this.events = [];
    }
}
export = EventRegistrar;
