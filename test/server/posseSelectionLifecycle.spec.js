const PossePrompt = require('../../server/game/gamesteps/shootout/shootoutposseprompt.js');
const ShooterPrompt = require('../../server/game/gamesteps/shootout/pickyershooterprompt.js');
const DudeCard = require('../../server/game/dudecard.js');

describe('Posse and shooter prompt compatibility', function() {
    beforeEach(function() {
        this.game = jasmine.createSpyObj('game', ['on', 'removeListener', 'raiseEvent',
            'resolveGameAction', 'addMessage', 'promptForSelect', 'markActionAsTaken']);
        this.game.isSolo = () => false;
        this.player = {name: 'player', outfit: {uuid: 'home'}, game: this.game};
        this.player.equals = player => player === this.player;
        this.game.getPlayersInFirstPlayerOrder = () => [this.player];
        this.dude = new DudeCard(this.player, {type_code: 'dude', bullets: 2, shooter: 'Stud'});
        this.dude.location = 'play area';
        this.player.cardsInPlay = [this.dude];
        this.shootout = {options: {}, leader: this.dude, mark: this.dude, leaderPlayer: this.player,
            isJob: () => true, isInShootout: () => true, pickShooter: jasmine.createSpy('shooter')};
        this.game.shootout = this.shootout;
    });

    it('waits for a valid job posse before joining or completing', function() {
        this.shootout.options.jobAbility = {card: this.dude, context: {}, posseCondition: () => false};
        const prompt = new PossePrompt(this.game, this.shootout, this.player);
        expect(prompt.formPosse(this.player, [])).toBe(true);
        expect(prompt.isComplete()).toBe(false);
        expect(prompt.activePromptTitle).toContain('does not pass Job condition');
        expect(this.game.resolveGameAction).not.toHaveBeenCalled();
        expect(this.game.markActionAsTaken).not.toHaveBeenCalled();
    });

    it('marks a valid job action and joins its leader before extra dudes', function() {
        const context = {};
        this.shootout.options.jobAbility = {card: this.dude, context, posseCondition: () => true};
        const prompt = new PossePrompt(this.game, this.shootout, this.player);
        prompt.formPosse(this.player, [this.dude]);
        expect(this.game.markActionAsTaken).toHaveBeenCalledWith(context);
        expect(this.game.resolveGameAction.calls.count()).toBe(2);
        const leader = this.game.resolveGameAction.calls.first().args[0].resolveProperties();
        expect(leader.card).toBe(this.dude);
        expect(leader.options.moveToPosse).toBe(false);
        expect(leader.options.doNotPutBounty).toBe(true);
        expect(prompt.isComplete()).toBe(true);
    });

    it('cancels a conditional job through its additional button', function() {
        this.shootout.options.jobAbility = {card: this.dude, posseCondition: () => true};
        const prompt = new PossePrompt(this.game, this.shootout, this.player);
        prompt.handleDefaultJoin();
        const properties = this.game.promptForSelect.calls.mostRecent().args[1];
        expect(properties.additionalButtons).toEqual([{text: 'Cancel', arg: 'cancel'}]);
        properties.onMenuCommand();
        expect(this.shootout.cancelled).toBe(true);
        expect(prompt.isComplete()).toBe(true);
    });

    it('defers shooter assignment to the chosen event handler', function() {
        this.game.raiseEvent.and.callFake((name, properties, handler) => {
            if(name === 'onShooterPicked') {
                this.pendingShooter = () => handler(properties);
            }
        });
        const prompt = new ShooterPrompt(this.game);
        prompt.pickShooter(this.player, this.dude);
        expect(this.shootout.pickShooter).not.toHaveBeenCalled();
        this.pendingShooter();
        expect(this.shootout.pickShooter).toHaveBeenCalledWith(this.dude);
        expect(prompt.isComplete()).toBe(true);
    });
});
