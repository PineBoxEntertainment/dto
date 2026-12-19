interface Options { defaultMin: number; defaultMax: number }
class MinMaxProperty {
    minValues: number[];
    maxValues: number[];
    defaultMin: number;
    defaultMax: number;

    constructor(options: Options) {
        this.minValues = [];
        this.maxValues = [];
        this.defaultMin = options.defaultMin;
        this.defaultMax = options.defaultMax;
    }

    setMin(value: number) {
        this.minValues.push(value);
    }

    removeMin(value: number) {
        const index = this.minValues.indexOf(value);
        if(index !== -1) {
            this.minValues.splice(index, 1);
        }
    }

    setMax(value: number) {
        this.maxValues.push(value);
    }

    removeMax(value: number) {
        const index = this.maxValues.indexOf(value);
        if(index !== -1) {
            this.maxValues.splice(index, 1);
        }
    }

    getMin() {
        if(this.minValues.length === 0) {
            return this.defaultMin;
        }

        return Math.max(...this.minValues);
    }

    getMax() {
        if(this.maxValues.length === 0) {
            return this.defaultMax;
        }

        return Math.min(...this.maxValues);
    }
}

export = MinMaxProperty;
