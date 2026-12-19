import type DrawCard = require('../drawcard.js');
import type DudeCard = require('../dudecard.js');
import type Player = require('../player.js');
function booleanCondition(bool1: unknown, bool2: unknown) {
    if((!bool1 && !bool2) || (bool1 && bool2)) {
        return 0;
    }
    return bool1 ? -1 : 1;
}

function combinedCost(card: DrawCard) {
    return [card].concat(card.attachments)
        .reduce<number | string>((cost, card) => {
            const printedCost = card.cost;
            // Preserve JS addition before the comparator's numeric subtraction.
            // For example, 0 + 'X' + 4 produces the hexadecimal string '0X4'.
            if(typeof cost === 'string' || typeof printedCost === 'string') {
                return String(cost) + String(printedCost);
            }
            return cost + Number(printedCost);
        }, 0);
}

const Priorities = {
    lowestInfluence: function() {
        return (dude1: DudeCard, dude2: DudeCard) => Number(dude1.getSundownInfluence()) - Number(dude2.getSundownInfluence());
    },
    highestInfluence: function() {
        return (dude1: DudeCard, dude2: DudeCard) => Number(dude2.getSundownInfluence()) - Number(dude1.getSundownInfluence());
    },
    highestBullets: function() {
        return (dude1: DudeCard, dude2: DudeCard) => Number(dude2.bullets) - Number(dude1.bullets);
    },
    highestControl: function() {
        return (card1: DrawCard, card2: DrawCard) => Number(card2.control) - Number(card1.control);
    },
    highestProduction: function() {
        return (card1: DrawCard, card2: DrawCard) => Number(card2.production) - Number(card1.production);
    },
    highestCost: function() {
        return (card1: DrawCard, card2: DrawCard) => Number(card2.cost) - Number(card1.cost);
    },
    highestStud: function(condition: (dude: DudeCard) => unknown = () => true) {
        return (dude1: DudeCard, dude2: DudeCard) => {
            if(dude1.isStud() && condition(dude1)) {
                if(dude2.isStud() && condition(dude2)) {
                    return Number(dude1.bullets) - Number(dude2.bullets);
                }
                return -1;
            }
            return dude2.isStud() && condition(dude2) ? 1 : 0;
        };
    },
    stud: function() {
        return (dude1: DudeCard, dude2: DudeCard) => booleanCondition(dude1.isStud(), dude2.isStud());
    },
    draw: function(afterShootout = false) {
        return (dude1: DudeCard, dude2: DudeCard) => {
            const isDraw1 = afterShootout ? dude1.isDrawAfterShootout() : dude1.isDraw();
            const isDraw2 = afterShootout ? dude2.isDrawAfterShootout() : dude2.isDraw();
            return booleanCondition(isDraw1, isDraw2);
        };
    },
    unbootedCard: function() {
        return (card1: DrawCard, card2: DrawCard) => booleanCondition(!card1.booted, !card2.booted);
    },
    mostAttachments: function() {
        return (card1: DrawCard, card2: DrawCard) => {
            const numAtt1 = card1.attachments.filter(att => !att.hasKeyword('condition')).length;
            const numAtt2 = card2.attachments.filter(att => !att.hasKeyword('condition')).length;
            return numAtt2 - numAtt1;
        };
    },
    lowestCombinedCost: function() {
        return (card1: DrawCard, card2: DrawCard) => Number(combinedCost(card1)) - Number(combinedCost(card2));
    },
    highestCombinedCost: function() {
        return (card1: DrawCard, card2: DrawCard) => Number(combinedCost(card2)) - Number(combinedCost(card1));
    },
    hasInfluence: function(atSundown = false) {
        return (dude1: DudeCard, dude2: DudeCard) => {
            const inf1 = atSundown ? Number(dude1.getSundownInfluence()) : dude1.influence;
            const inf2 = atSundown ? Number(dude2.getSundownInfluence()) : dude2.influence;
            return booleanCondition(inf1, inf2);
        };
    },
    isSkilled: function() {
        return (dude1: DudeCard, dude2: DudeCard) => booleanCondition(dude1.isSkilled(), dude2.isSkilled());
    },
    isAtHome: function() {
        return (dude1: DudeCard, dude2: DudeCard) => booleanCondition(dude1.isAtHome(), dude2.isAtHome());
    },
    isInOpponentHome: function() {
        return (dude1: DudeCard, dude2: DudeCard) => {
            const isAtOppHome1 = dude1.isInOpponentsHome();
            const isAtOppHome2 = dude2.isInOpponentsHome();
            return booleanCondition(isAtOppHome1, isAtOppHome2);
        };
    },
    notControlledBy: function(player: Player) {
        return (card1: DrawCard, card2: DrawCard) => booleanCondition(card1.controller !== player, card2.controller !== player);
    }
};

export = {
    Priorities,
    booleanCondition
};
