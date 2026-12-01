import type DrawCard = require('./drawcard.js');
import TechniqueAction = require('./techniqueaction.js');
import ActionCard = require('./actioncard.js');

class TechniqueCard extends ActionCard {
    declare comboTarget?: unknown;
    isSameTao(card: DrawCard & {getTaoKeywords?(): string[]}) {
        if(!card.hasKeyword('technique')) {
            return false;
        }
        if(!card.getTaoKeywords) {
            throw new TypeError('A technique requires Tao keywords');
        }
        const cardTaoKeywords = card.getTaoKeywords();
        if(cardTaoKeywords.length <= 0) {
            return false;
        }
        const thisTaoKeywords = this.getTaoKeywords();
        if(thisTaoKeywords.length <= 0) {
            return false;
        }
        return thisTaoKeywords[0] === cardTaoKeywords[0];
    }

    isTaoTechnique() {
        return this.getTaoKeywords().length > 0;
    }

    getTaoKeywords() {
        return this.findKeywords(keyword => keyword.toLowerCase().startsWith('tao of'));
    }

    getComboAbility(): TechniqueAction | undefined {
        return this.abilities.actions.find((action): action is TechniqueAction => action instanceof TechniqueAction && !!action.combo);
    }
}

export = TechniqueCard;
