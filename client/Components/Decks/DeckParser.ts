import type { CardData, PackData } from '../../contracts/data';
export interface ImportOptions { imported?: boolean; bbCode?: boolean; markdown?: boolean }
const plainPattern = /^(.+)\s?\(((?:.(?!.*\())+)$/;
const bbPattern = /^\[.*?\](.*)\[.+(?:\[i\]\()(.+)\[\/i\]$/;
const mdPattern = /^\[(.*)\].+_\((.+)_$/;

export function lookupCardByName({ cardTitle, cards, packs, options = {} }: { cardTitle: string; cards: CardData[]; packs: PackData[]; options?: ImportOptions }) {
    let pattern = plainPattern;
    if(options.bbCode) {
        pattern = bbPattern;
    }
    if(options.markdown) {
        pattern = mdPattern;
    }
    const match = cardTitle.trim().match(pattern);
    if(!match) {
        const matching = cards.filter(card => card.title.toLowerCase() === cardTitle.trim().toLowerCase()).sort((a, b) => compareCardByAvailableDate(a, b, packs));
        return { card: matching[0], pack: packs.find(pack => pack.code === matching[0]?.pack_code) };
    }

    const shortName = match[1].trim().toLowerCase();
    let packName = match[2] && match[2].trim().toLowerCase();
    // remove last ")"
    packName = packName.slice(0, -1);
    const pack = packName ? packs.find(pack => pack.code.toLowerCase() === packName || pack.name.toLowerCase() === packName) : undefined;

    const matchingCards = cards.filter(card => {
        if(pack) {
            return pack.code === card.pack_code && card.title.toLowerCase() === shortName;
        }

        return card.title.toLowerCase() === shortName;
    });

    matchingCards.sort((a, b) => compareCardByAvailableDate(a, b, packs));

    return { card: matchingCards[0], pack };
}

function compareCardByAvailableDate(a: CardData, b: CardData, packs: PackData[]) {
    const packA = packs.find(pack => pack.code === a.pack_code);
    const packB = packs.find(pack => pack.code === b.pack_code);

    if(!packA?.available) {
        return packB?.available ? 1 : 0;
    }
    if(!packB?.available) {
        return -1;
    }
    return packA.available.localeCompare(packB.available);
}
