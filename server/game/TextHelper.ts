import pluralize = require('pluralize');

const TextHelper = {
    /**
     * Returns the pluralized form of the word including the count.
     *
     * TextHelper.count(1, 'card') === '1 card'
     * TextHelper.count(2, 'card') === '2 cards'
     */
    count: function(count: number, word: string) {
        return pluralize(word, count, true);
    }
};

export = TextHelper;
