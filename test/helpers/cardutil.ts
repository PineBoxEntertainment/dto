import type { CardData } from '../../server/types/cards.js';
const CardUtil = {
    matchCardByNameAndPack(labelOrName: string) {
        let title = labelOrName;
        let pack: string | undefined;
        const match = labelOrName.match(/^(.*)\s\((.*)\)$/);
        if(match) {
            title = match[1];
            pack = match[2];
        }

        return function(cardData: Partial<Pick<CardData, 'title' | 'pack_code'>>) {
            return cardData.title === title && (!pack || cardData.pack_code === pack);
        };
    }
};

export = CardUtil;
