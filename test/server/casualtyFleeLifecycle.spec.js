const FleePrompt = require('../../server/game/gamesteps/shootout/runorgunprompt.js');
const CasualtyPrompt = require('../../server/game/gamesteps/shootout/takeyerlumpsprompt.js');
const DudeCard = require('../../server/game/dudecard.js');

describe('Fleeing and casualty prompt compatibility', function() {
    beforeEach(function() {
        this.game = jasmine.createSpyObj('game', ['on', 'removeListener', 'raiseEvent',
            'promptForSelect', 'addAlert', 'addMessage']);
        this.game.isSolo = () => false;
        this.player = {name: 'player', game: this.game, outfit: {uuid: 'home'}, casualties: 0,
            dudesCannotFlee: () => false};
        this.player.equals = player => player === this.player;
        this.game.getPlayersInFirstPlayerOrder = () => [this.player];
        this.cards = [new DudeCard(this.player, {type_code: 'dude'}), new DudeCard(this.player, {type_code: 'dude'})];
        this.player.cardsInPlay = this.cards;
        this.posse = {isEmpty: () => false, getDudes: condition => this.cards.filter(condition || (() => true))};
        this.shootout = {getPosseByPlayer: () => this.posse, sendHome: jasmine.createSpy('home'),
            actOnPlayerPosse: (_player, handler) => this.cards.forEach(handler)};
        this.game.shootout = this.shootout;
    });

    it('skips a player when every dude is forbidden from fleeing', function() {
        this.cards.forEach(card => spyOn(card, 'cannotFlee').and.returnValue(true));
        const prompt = new FleePrompt(this.game);
        expect(prompt.continue()).toBe(true);
        expect(this.game.promptForSelect).not.toHaveBeenCalled();
        expect(this.shootout.sendHome).not.toHaveBeenCalled();
    });

    it('sends eligible dudes home through All dudes run and completes that player', function() {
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

    it('emits the taken-casualties event and skips a zero-casualty player', function() {
        const prompt = new CasualtyPrompt(this.game);
        expect(prompt.continue()).toBe(true);
        expect(this.game.raiseEvent).toHaveBeenCalledWith('onTakenCasualties', {
            player: this.player, shootout: this.shootout, casualtiesTaken: prompt.casualtiesTaken
        });
        expect(this.game.promptForSelect).not.toHaveBeenCalled();
    });

    it('records each casualty and retains the original source in its context', function() {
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
