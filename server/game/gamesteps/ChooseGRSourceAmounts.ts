import range = require('lodash.range');

import BaseStep = require('./basestep.js');
import type {GhostRockSpend, GhostRockSpender, GhostRockPayment, GhostRockPaymentSource, GhostRockPromptGame} from '../types/ghostRock.js';

class ChooseGRSourceAmounts<Player extends GhostRockSpender<Player, Context>, Context = unknown,
    Game extends GhostRockPromptGame<Player> = GhostRockPromptGame<Player>> extends BaseStep<Game, Player> {
    remainingAmount: number;
    player: Player;
    sources: GhostRockPaymentSource[];
    spendParams: GhostRockSpend<Player, Context>;
    callback: (sources: GhostRockPayment[]) => void;
    usedSources: GhostRockPayment[];
    declare currentSource?: GhostRockPaymentSource;
    constructor(game: Game, spendParams: GhostRockSpend<Player, Context>, callback: (sources: GhostRockPayment[]) => void) {
        super(game);

        this.remainingAmount = spendParams.amount;
        this.player = spendParams.player;
        this.sources = this.player.getSpendableGhostRockSources(spendParams);
        this.spendParams = spendParams;
        this.callback = callback;
        this.usedSources = [];
    }

    continue() {
        while(this.sources.length > 0) {
            if(this.remainingAmount === 0) {
                return;
            }

            this.currentSource = this.sources.shift();
            if(!this.currentSource) {
                throw new TypeError('Missing ghost-rock payment source');
            }
            const currentAvailable = this.currentSource.ghostrock;
            const maxAmount = Math.min(this.remainingAmount, currentAvailable);
            const minAmount = Math.max(0, this.remainingAmount - this.getMaxRemainingAvailable());

            if(this.sources.length > 0 && minAmount !== maxAmount) {
                const buttons = range(minAmount, maxAmount + 1).reverse().map(amount => {
                    return { text: amount.toString(), method: 'payGhostRock', arg: amount };
                });
                this.game.promptWithMenu(this.player, this, {
                    activePrompt: {
                        menuTitle: `Select amount from ${this.currentSource.name}`,
                        buttons: buttons
                    }
                });
                return false;
            }

            this.payGhostRock(this.player, maxAmount);
        }
    }

    getMaxRemainingAvailable() {
        return this.sources.reduce((sum, source) => sum + source.ghostrock, 0);
    }

    payGhostRock(_player: Player, amount: number) {
        if(!this.currentSource) {
            throw new TypeError('Missing current ghost-rock payment source');
        }
        this.remainingAmount -= amount;
        this.currentSource.modifyGhostRock(-amount);
        this.usedSources.push({ source: this.currentSource, amount });

        if(this.remainingAmount === 0) {
            this.callback(this.usedSources);
        }

        return true;
    }
}

export = ChooseGRSourceAmounts;
