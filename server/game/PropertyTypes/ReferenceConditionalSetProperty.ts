interface Source { uuid?: string }
interface Reference<Context, Result> { source: string | undefined; condition: ((context: Context) => Result | boolean) | null }
class ReferenceConditionalSetProperty<Context = unknown, Result = unknown> {
    references: Map<string, Reference<Context, Result>[]>;

    constructor() {
        this.references = new Map<string, Reference<Context, Result>[]>();
    }

    add(key: string, source?: Source | null, condition: ((context: Context) => Result | boolean) | null = () => true) {
        const lowerCaseKey = key.toLowerCase();
        const currentRefArray = this.references.get(lowerCaseKey) || [];
        currentRefArray.unshift({ source: (source ? source.uuid : ''), condition });
        this.references.set(lowerCaseKey, currentRefArray);
    }

    remove(key: string, source?: Source | null) {
        const lowerCaseKey = key.toLowerCase();
        let currentRefArray = this.references.get(lowerCaseKey);
        if(currentRefArray) {
            currentRefArray = currentRefArray.filter(studRef => studRef.source !== (source ? source.uuid : ''));
            if(currentRefArray.length === 0) {
                this.references.delete(lowerCaseKey);
            } else {
                this.references.set(lowerCaseKey, currentRefArray);
            }
        }
    }

    contains(key: string, conditionContext?: Context) {
        const lowerCaseValue = key.toLowerCase();
        const currentRefArray = this.references.get(lowerCaseValue);
        if(!currentRefArray || currentRefArray.length === 0) {
            return false;
        }
        return !currentRefArray[0].condition || currentRefArray[0].condition(conditionContext as Context);
    }

    getReferenceArray(key: string) {
        const lowerCaseValue = key.toLowerCase();
        return this.references.get(lowerCaseValue) || [];
    }

    clear() {
        this.references.clear();
    }

    size() {
        let size = 0;

        for(const count of this.references.values()) {
            if(Number(count) > 0) {
                size += 1;
            }
        }

        return size;
    }

    clone() {
        const clonedSet = new ReferenceConditionalSetProperty<Context, Result>();
        clonedSet.references = new Map(this.references);
        return clonedSet;
    }
}

export = ReferenceConditionalSetProperty;
