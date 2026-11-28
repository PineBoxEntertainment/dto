export type SpyMethods<Methods extends string> = { [Method in Methods]: jasmine.Spy };

// Jasmine 2's declaration returns any. Confine that boundary to the exact
// requested method names; partial doubles still need their real data fields.
export function spyObject<const Methods extends readonly string[]>(name: string, methods: Methods): SpyMethods<Methods[number]> {
    return jasmine.createSpyObj(name, [...methods]) as SpyMethods<Methods[number]>;
}
export type MethodKeys<Subject> = { [Key in keyof Subject]: Subject[Key] extends (...args: never[]) => unknown ? Key : never }[keyof Subject];
export type WithSpies<Subject, Keys extends keyof Subject> = Subject & { [Key in Keys]: Subject[Key] & jasmine.Spy };
export function spyMethods<Subject extends object, const Keys extends MethodKeys<Subject>>(subject: Subject, methods: readonly Keys[]): WithSpies<Subject, Keys> {
    for(const method of methods) {
        spyOn(subject, method);
    }
    return subject as WithSpies<Subject, Keys>;
}
