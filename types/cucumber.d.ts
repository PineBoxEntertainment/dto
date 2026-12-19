// Callable surface verified against the installed Cucumber 4.2 support-code builder.
declare module 'cucumber' {
    type StepResult = void | Promise<void>;
    export function Given<World, Args extends unknown[]>(pattern: string | RegExp, implementation: (this: World, ...args: Args) => StepResult): void;
    export const When: typeof Given;
    export const Then: typeof Given;
    export function BeforeAll(implementation: () => StepResult): void;
    export function AfterAll(implementation: () => StepResult): void;
    export function Before(implementation: () => StepResult): void;
    export function setDefaultTimeout(milliseconds: number): void;
}
