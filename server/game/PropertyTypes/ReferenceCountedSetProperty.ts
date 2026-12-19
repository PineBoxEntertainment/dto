class ReferenceCountedSetProperty {
    referenceCounts: Map<string, number>;

    constructor() {
        this.referenceCounts = new Map<string, number>();
    }

    add(value: string) {
        const lowerCaseValue = value.toLowerCase();
        const currentCount = this.referenceCounts.get(lowerCaseValue) || 0;
        this.referenceCounts.set(lowerCaseValue, currentCount + 1);
    }

    remove(value: string) {
        const lowerCaseValue = value.toLowerCase();
        const currentCount = this.referenceCounts.get(lowerCaseValue) || 0;
        this.referenceCounts.set(lowerCaseValue, currentCount - 1);
    }

    contains(value: string) {
        const lowerCaseValue = value.toLowerCase();
        const currentCount = this.referenceCounts.get(lowerCaseValue) || 0;
        return currentCount > 0;
    }

    getValue(value: string) {
        const lowerCaseValue = value.toLowerCase();
        return this.referenceCounts.get(lowerCaseValue) || 0;
    }

    getValues() {
        const values: string[] = [];

        for(const [value, count] of this.referenceCounts) {
            if(count > 0) {
                values.push(value);
            }
        }

        return values;
    }

    clear() {
        this.referenceCounts.clear();
    }

    size() {
        let size = 0;

        for(const count of this.referenceCounts.values()) {
            if(count > 0) {
                size += 1;
            }
        }

        return size;
    }

    clone() {
        const clonedSet = new ReferenceCountedSetProperty();
        clonedSet.referenceCounts = new Map(this.referenceCounts);
        return clonedSet;
    }
}

export = ReferenceCountedSetProperty;
