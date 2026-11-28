
import DrawCard = require('./drawcard.js');

class JokerCard extends DrawCard {
    get value() {
        return null;
    }

    set value(_amount: number | null | undefined) {
    }

    getMenu() {
        return [{ method: 'discard', text: 'Discard' }];
    }
}

export = JokerCard;
