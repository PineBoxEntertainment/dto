const MathHelper = {
    /** Returns a random integer from 0 to max - 1. */
    randomInt(max: number): number {
        return Math.floor(Math.random() * max);
    }
};

export = MathHelper;
