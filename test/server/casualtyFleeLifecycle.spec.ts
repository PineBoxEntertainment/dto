import type Game from '../../server/game/game.js';
import type Player from '../../server/game/player.js';
import type DrawCard from '../../server/game/drawcard.js';
import type {QueuedStep} from '../../server/game/types/pipeline.js';

import type {ShootoutJob} from '../../server/game/types/shootouts.js';
import type {StandardPlayContext} from '../../server/game/types/standardPlay.js';
import {game as gameFixture, player as playerFixture} from '../helpers/fixtures.js';
import {spyMethods, spyObject, type WithSpies} from '../helpers/spies.js';

import {shootout as shootoutFixture} from '../helpers/shootout.js';

import OutfitCard = require('../../server/game/outfitcard.js');
import Shootout = require('../../server/game/gamesteps/shootout.js');

function job(card: DrawCard, context?: StandardPlayContext) {
    return {...spyObject('job', ['unpayCosts', 'setResult', 'reset']), card, context,
        posseCondition: () => true} satisfies ShootoutJob;
}
function runStep(step: QueuedStep) { return (typeof step === 'function' ? step() : step).continue(); }
interface Fixture {
    game: WithSpies<Game, 'raiseEvent' | 'promptForSelect' | 'addAlert' | 'addMessage'>;
    player: Player;
    cards: [DudeCard, DudeCard];
    shootout: WithSpies<Shootout, 'sendHome'>;
}
import FleePrompt = require('../../server/game/gamesteps/shootout/runorgunprompt.js');
import CasualtyPrompt = require('../../server/game/gamesteps/shootout/takeyerlumpsprompt.js');
import DudeCard = require('../../server/game/dudecard.js');

describe('Fleeing and casualty prompt compatibility', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.game = spyMethods(gameFixture(), ['raiseEvent', 'promptForSelect', 'addAlert', 'addMessage']);
        this.game.isSolo = () => false;
        this.player = playerFixture(this.game);
        this.player.outfit = new OutfitCard(this.player, {type_code: 'outfit'});
        this.game.playersAndSpectators[this.player.name] = this.player;
        this.game.getPlayersInFirstPlayerOrder = () => [this.player];
        this.cards = [new DudeCard(this.player, {type_code: 'dude'}), new DudeCard(this.player, {type_code: 'dude'})];
        this.player.cardsInPlay = this.cards;
        this.shootout = spyMethods(shootoutFixture(this.game, this.cards[0]), ['sendHome']);
        this.cards.forEach(card => this.shootout.leaderPosse.addToPosse(card));
        this.game.shootout = this.shootout;
    });

    it('skips a player when every dude is forbidden from fleeing', function(this: Fixture) {
        this.cards.forEach(card => spyOn(card, 'cannotFlee').and.returnValue(true));
        const prompt = new FleePrompt(this.game);
        expect(prompt.continue()).toBe(true);
        expect(this.game.promptForSelect).not.toHaveBeenCalled();
        expect(this.shootout.sendHome).not.toHaveBeenCalled();
    });

    it('sends eligible dudes home through All dudes run and completes that player', function(this: Fixture) {
        spyOn(this.cards[0], 'cannotFlee').and.returnValue(true);
        spyOn(this.cards[1], 'cannotFlee').and.returnValue(false);
        const prompt = new FleePrompt(this.game);
        const context = {game: this.game, player: this.player};
        const options = {isCardEffect: false, reason: 'fleeing'};
        prompt.runOrGun(context, options);
        this.game.promptForSelect.calls.mostRecent().args[1].onMenuCommand(this.player, 'allrun');
        expect(this.shootout.sendHome).toHaveBeenCalledTimes(1);
        expect(this.shootout.sendHome).toHaveBeenCalledWith(this.cards[1], context, options);
        expect(prompt.isComplete()).toBe(true);
    });

    it('emits the taken-casualties event and skips a zero-casualty player', function(this: Fixture) {
        const prompt = new CasualtyPrompt(this.game);
        expect(prompt.continue()).toBe(true);
        expect(this.game.raiseEvent).toHaveBeenCalledWith('onTakenCasualties', {
            player: this.player, shootout: this.shootout, casualtiesTaken: prompt.casualtiesTaken
        });
        expect(this.game.promptForSelect).not.toHaveBeenCalled();
    });

    it('records each casualty and retains the original source in its context', function(this: Fixture) {
        const source = {title: 'ability'};
        this.player.casualties = 3;
        this.player.coverCasualties = number => {
            this.player.casualties -= number;
        };
        const prompt = new CasualtyPrompt(this.game, [], source);
        prompt.modifyCasualties(this.player, this.cards[0], 2);
        expect(this.player.casualties).toBe(1);
        expect(prompt.casualtiesTaken).toEqual([this.cards[0]]);
        const context = prompt.createContext(this.cards[0], this.player);
        expect(context.source).toBe(source);
        expect(context.casualty).toBe(this.cards[0]);
        expect(context.isCasualty).toBe(true);
    });
});
