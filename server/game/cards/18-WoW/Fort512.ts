import Fort51 = require('../13-O4B/Fort51.js');

class Fort512 extends Fort51 {
    static code = '26001';
    isAllowedInfluence(influence: number, cost: number) {
        return influence <= cost;
    }
}

export = Fort512;
