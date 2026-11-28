import type Game = require('../game.js');
import DrawCard = require('../drawcard.js');
import DudeCard = require('../dudecard.js');

import type { EngineDeckData, NumericStat } from '../types/physicalCards.js';
import type { PokerCard } from '../types/poker.js';
import type { PlayWindowState } from '../types/playWindows.js';
import type { PossePromptShootout } from '../types/possePrompts.js';
import type { CasualtySummary } from '../types/casualties.js';
import type { SoloTargetContext, SoloDiscardOptions } from '../types/solo.js';

import uuid = require('uuid');

import Player = require('../player.js');
import GunfighterArchetype = require('./Archetypes/GunfighterArchetype.js');
import HandResult = require('../handresult.js');
import SoloPriorities = require('./priorities.js');
const {Priorities} = SoloPriorities;
import BaseArchetype = require('./Archetypes/BaseArchetype.js');

class Automaton extends Player {
    declare cardsInPlay: DrawCard[];
    declare hand: DrawCard[];
    declare drawDeck: DrawCard[];
    declare drawHand: DrawCard[];
    declare deck: EngineDeckData & {standaloneDeckId?: string | number};
    declare standaloneDeckId?: string | number;
    decisionEngine: GunfighterArchetype;
    constructor(game: Game, user: import('../types/core.js').EngineUser) {
        super(uuid.v1(), user, false, game);
        this.decisionEngine = new GunfighterArchetype(game, this);
    }

    isAutomaton() {
        return true;
    }

    prepareDecks() {
        super.prepareDecks();
        this.standaloneDeckId = this.deck.standaloneDeckId;
    }

    discardFromHand(number = 1, callback: (cards: DrawCard[]) => unknown = () => true, options: SoloDiscardOptions = {}, context?: object) {
        const updatedOptions = Object.assign({ discardExactly: false }, options);
        const cardsToDiscard = this.getCardsToDiscard(number, updatedOptions);
        if(updatedOptions.discardExactly && cardsToDiscard.length !== number) {
            return;
        }
        this.discardCards(cardsToDiscard, discarded => {
            callback(discarded);
        }, updatedOptions, context);
    }

    selectScientistToInvent(gadget: DrawCard, successHandler: (context: import('../types/core.js').PullContext, scientist: DudeCard) => unknown, scientistCondition?: (dude: DudeCard) => unknown) {
        // TODO M2 solo - update this once there will be Automaton rules for this
        super.selectScientistToInvent(gadget, successHandler, scientistCondition);
    }

    finalizeDrawHand(handResult: HandResult | null) {
        if(this.drawHand.length > 5) {
            if(!handResult || !handResult.getHandRank().cards) {
                throw new TypeError('A Solo draw hand requires ranked cards');
            }
            const rankedCards = handResult.getHandRank().cards;
            const cardsToDiscard = this.drawHand.filter(drawCard =>
                !rankedCards?.map(card => card?.uuid).includes(drawCard.uuid));
            this.discardCards(cardsToDiscard, () =>
                this.game.addMessage('{0} discards {1} to make its draw hand', this, cardsToDiscard));
        }
    }

    makeDrawHand(studBonus: number, drawBonus: NumericStat) {
        this.drawCardsToDrawHand(studBonus).thenExecute((event: unknown) => {
            const studCards = requireDrawnCards(event);
            if(drawBonus) {
                const event = this.drawCardsToDrawHand(drawBonus);
                if(!event.isNull?.()) {
                    event.thenExecute((event: unknown) => {
                        const drawCards = requireDrawnCards(event);
                        this.game.addAlert('warn', '{0} draws additional cards to draw hand: {1}', this, drawCards);
                        const bestHandResult = drawCards.reduce<HandResult | null>((bestHandResult, drawCard) => {
                            const handResult = new HandResult(requirePokerCards(studCards.concat([drawCard])), false, true);
                            if(!bestHandResult || Number(bestHandResult.getHandRank().rank) < Number(handResult.getHandRank().rank)) {
                                return handResult;
                            }
                            if(bestHandResult.getHandRank().rank === handResult.getHandRank().rank) {
                                if(bestHandResult.getHandRank().cheatin && !handResult.getHandRank().cheatin) {
                                    return handResult;
                                }
                                if(bestHandResult.getHandRank().jokersUsed && !handResult.getHandRank().jokersUsed) {
                                    return handResult;
                                }
                            }
                            return bestHandResult;
                        }, null);
                        this.finalizeDrawHand(bestHandResult);
                    });
                } else {
                    this.finalizeDrawHand(new HandResult(requirePokerCards(studCards), false, true));
                }
            } else {
                this.finalizeDrawHand(new HandResult(requirePokerCards(studCards), false, true));
            }
        });
    }

    makeAutomatonPull(playWindow: PlayWindowState<Player>) {
        if(this.drawDeck.length === 0) {
            this.shuffleDiscardToDrawDeck();
        }
        const pulledCard = this.drawDeck[0];
        if(!pulledCard) {
            throw new TypeError('An Automaton pull requires a card');
        }
        if(pulledCard.getType() === 'joker') {
            this.game.addAlert('info', '{0} makes an Automaton pull: {1}', this, pulledCard);
        } else {
            this.game.addAlert('info', '{0} makes an Automaton pull: {1}of{2}({3} )',
                this, pulledCard.getValueText(), pulledCard.suit, pulledCard);
        }
        this.decisionEngine.automatonPulls(pulledCard, playWindow);
    }

    isInCheckAfterMove(dude: DudeCard, destinationUuid: string) {
        const clonedGame = this.game.clone();
        const clonedDude = clonedGame.findCardInPlayByUuid(dude.uuid);
        if(!(clonedDude instanceof DudeCard)) {
            throw new TypeError('Simulated dude is absent from the cloned game');
        }
        clonedDude.moveToLocation(destinationUuid);
        this.game.simulateSundown(clonedGame);
        return clonedDude.controller.isInCheck();
    }

    pickShooter(availableDudes: DudeCard[]) {
        const sortConditions = [
            Priorities.highestStud(dude => Number(dude.bullets) > 1),
            Priorities.highestBullets(),
            Priorities.unbootedCard(),
            Priorities.lowestInfluence()
        ];
        return BaseArchetype.highestPriority(availableDudes, sortConditions);
    }

    chooseCalloutParticipants(leaderCond: (card: DudeCard) => unknown, markCond: (card: DrawCard) => unknown): {leader: DudeCard; mark: DudeCard} | {leader?: undefined; mark?: undefined} {
        const orderedMarks = this.getOrderedMarks(markCond);
        if(!orderedMarks.length) {
            return {};
        }
        let chosenLeader: DudeCard | undefined;
        const chosenMark = orderedMarks.find(mark => {
            const orderedLeaders = this.getOrderedLeaders(card => leaderCond(card) && card.gamelocation === mark.gamelocation, mark);
            if(orderedLeaders.length) {
                chosenLeader = orderedLeaders[0];
                return true;
            }
            return false;
        });
        if(chosenLeader && chosenMark) {
            return {leader: chosenLeader, mark: requireDude(chosenMark)};
        }
        return {leader: undefined, mark: undefined};
    }

    getOrderedLeaders(condition: (card: DudeCard) => unknown = () => true, mark?: DrawCard) {
        const unbootedDudes = this.cardsInPlay.filter((card): card is DudeCard => card instanceof DudeCard && card.getType() === 'dude' && !card.booted && !!condition(card));
        const orderedDudes = this.orderByTargetPriority(unbootedDudes, 'chooseLeader', { mark });
        if(orderedDudes && orderedDudes.length) {
            return orderedDudes;
        }
        return [];
    }

    getOrderedMarks(condition: (card: DrawCard) => unknown = () => true) {
        const possibleMarks = this.game.filterCardsInPlay(card => condition(card));
        const orderedMarks = this.orderByTargetPriority(possibleMarks, 'chooseMark');
        if(orderedMarks && orderedMarks.length) {
            return orderedMarks;
        }
        return [];
    }

    handlePlayWindow(playWindow: PlayWindowState<Player>) {
        this.makeAutomatonPull(playWindow);
        this.game.queueSimpleStep(() => {
            playWindow.markActionAsTaken(this);
        });
    }

    orderByTargetPriority<Card extends DrawCard>(targets: Card[], gameAction: string, context?: SoloTargetContext) {
        const orderFunc = this.decisionEngine.targetPriorities(gameAction, targets, context);
        if(orderFunc) {
            const ordered = orderFunc();
            if(!hasSameTargets(ordered, targets)) {
                throw new TypeError('Solo ordering must retain target identities');
            }
            return ordered;
        }
        return targets;
    }

    getCardsToDiscard(number: number, properties: SoloDiscardOptions = {}) {
        const discardReflex = this.decisionEngine.programmedReflex('discardFromHand', properties);
        if(discardReflex) {
            return discardReflex(number);
        }
        return [];
    }

    getCardsToDiscardOnNightfall() {
        return this.hand.length ?
            this.getCardsToDiscard(this.getNumberOfDiscardsAtNightfall(), { forNightfall: true }) : [];
    }

    getCardsToDiscardDownToHandSize() {
        return this.hand.length > this.handSize ?
            this.getCardsToDiscard(this.hand.length - this.handSize) : [];
    }

    decideCallout(caller: DudeCard, callee: DudeCard) {
        const calloutReflex = this.decisionEngine.programmedReflex('callout');
        if(calloutReflex && calloutReflex(caller, callee)) {
            caller.acceptCallout(callee.controller, callee.uuid);
        } else {
            caller.rejectCallout(callee.controller, callee.uuid);
        }
    }

    decideJobOpposing(job: PossePromptShootout) {
        const jobOpposeReflex = this.decisionEngine.programmedReflex('jobOppose');
        return jobOpposeReflex && jobOpposeReflex(job);
    }

    decideReacts(card: DrawCard, event: unknown) {
        const reactReflex = this.decisionEngine.programmedReflex('react');
        return reactReflex && reactReflex(card, event);
    }

    getDudesToFormPosse(shootout: PossePromptShootout) {
        const joinPosseReflex = this.decisionEngine.programmedReflex('joinPosse');
        if(joinPosseReflex) {
            return joinPosseReflex(shootout);
        }

        return [];
    }

    getDudesToFlee(availableDudes: DudeCard[]) {
        const fleeReflex = this.decisionEngine.programmedReflex('sendHome', { isFlee: true });
        if(fleeReflex) {
            return fleeReflex(availableDudes);
        }

        return [];
    }

    getCardsToDiscardForUpkeep(cardsWithUpkeep: DrawCard[]) {
        const upkeepReflex = this.decisionEngine.programmedReflex('upkeepDiscard');
        if(upkeepReflex) {
            return upkeepReflex(cardsWithUpkeep);
        }

        return [];
    }

    getCasualties(casualtyContext: CasualtySummary, firstCasualty?: DrawCard) {
        const casualtyReflex = this.decisionEngine.programmedReflex('assignCasualties');
        if(casualtyReflex) {
            return casualtyReflex(casualtyContext, firstCasualty);
        }

        return [];
    }
}

function requireDude(card: DrawCard): DudeCard {
    if(!(card instanceof DudeCard)) {
        throw new TypeError('A Solo callout requires a dude');
    }
    return card;
}
function hasSameTargets<Card extends DrawCard>(ordered: DrawCard[], original: Card[]): ordered is Card[] {
    return ordered.every(card => original.some(candidate => candidate === card));
}
function requireDrawnCards(event: unknown): DrawCard[] {
    const cards: unknown = event && typeof event === 'object' ? Reflect.get(event, 'cards') : undefined;
    if(!Array.isArray(cards) || !cards.every((card): card is DrawCard => card instanceof DrawCard)) {
        throw new TypeError('A Solo draw event requires physical cards');
    }
    return cards;
}
function requirePokerCards(cards: DrawCard[]): (DrawCard & PokerCard)[] {
    if(!cards.every((card): card is DrawCard & PokerCard => typeof card.value === 'number' && typeof card.code === 'string' &&
        (card.suit === undefined || typeof card.suit === 'string') && typeof card.getType() === 'string')) {
        throw new TypeError('Poker evaluation requires card values and codes');
    }
    return cards;
}
export = Automaton;
