interface Source { uuid?: string }
interface Reference<Context> { source: string | undefined; condition: ((context: Context) => unknown) | null }
class ReferenceConditionalSetProperty<Context = unknown> {
    references: Map<string, Reference<Context>[]>;

    constructor() {
        this.references = new Map<string, Reference<Context>[]>();
    }

    add(key: string, source?: Source | null, condition: ((context: Context) => unknown) | null = () => true) {
        let lowerCaseKey = key.toLowerCase();
        let currentRefArray = this.references.get(lowerCaseKey) || [];
        currentRefArray.unshift({ source: (source ? source.uuid : ''), condition });
        this.references.set(lowerCaseKey, currentRefArray);
    }

    remove(key: string, source?: Source | null) {
        let lowerCaseKey = key.toLowerCase();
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

    contains(key: string, conditionContext: Context) {
        let lowerCaseValue = key.toLowerCase();
        let currentRefArray = this.references.get(lowerCaseValue);
        if(!currentRefArray || currentRefArray.length === 0) {
            return false;
        }
        return !currentRefArray[0].condition || currentRefArray[0].condition(conditionContext);
    }

    getReferenceArray(key: string) {
        let lowerCaseValue = key.toLowerCase();
        return this.references.get(lowerCaseValue) || [];
    }

    clear() {
        this.references.clear();
    }

    size() {
        let size = 0;

        for(let count of this.references.values()) {
            if(Number(count) > 0) {
                size += 1;
            }
        }

        return size;
    }

    clone() {
        let clonedSet = new ReferenceConditionalSetProperty<Context>();
        clonedSet.references = new Map(this.references);
        return clonedSet;
    }
}

export = ReferenceConditionalSetProperty;
