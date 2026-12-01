import type {GhostRockHolder, GhostRockSpend} from './types/ghostRock.js';

class GhostRockSource<Params = Partial<GhostRockSpend>> {
    playerOrCard: GhostRockHolder;
    allowSpendingFunc: (params: Params) => boolean;
    constructor(playerOrCard: GhostRockHolder, allowSpendingFunc: (params: Params) => boolean = () => true) {
        this.playerOrCard = playerOrCard;
        this.allowSpendingFunc = allowSpendingFunc;
    }

    get ghostrock() {
        return this.playerOrCard.ghostrock;
    }

    get name() {
        if(this.playerOrCard.getGameElementType() === 'player') {
            return `${this.playerOrCard.name}'s stash`;
        }

        return this.playerOrCard.title;
    }

    allowSpendingFor(spendParams: Params) {
        return this.allowSpendingFunc(spendParams);
    }

    modifyGhostRock(amount: number) {
        this.playerOrCard.modifyGhostRock(amount);
    }
}

export = GhostRockSource;
