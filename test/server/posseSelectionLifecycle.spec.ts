import type Game from '../../server/game/game.js';
import type Player from '../../server/game/player.js';
import type DrawCard from '../../server/game/drawcard.js';
import type {QueuedStep} from '../../server/game/types/pipeline.js';

import type {ShootoutJob} from '../../server/game/types/shootouts.js';
import type {StandardPlayContext} from '../../server/game/types/standardPlay.js';
import {game as gameFixture, player as playerFixture} from '../helpers/fixtures.js';
import {spyMethods, spyObject, type WithSpies} from '../helpers/spies.js';
import {defined} from '../helpers/assertions.js';
import {actionContext} from '../helpers/actionContext.js';
import {shootout as shootoutFixture} from '../helpers/shootout.js';
import Event = require('../../server/game/event.js');
import OutfitCard = require('../../server/game/outfitcard.js');
import Shootout = require('../../server/game/gamesteps/shootout.js');

function job(card: DrawCard, context?: StandardPlayContext) {
    return {...spyObject('job', ['unpayCosts', 'setResult', 'reset']), card, context,
        posseCondition: () => true} satisfies ShootoutJob;
}
function runStep(step: QueuedStep) { return (typeof step === 'function' ? step() : step).continue(); }
interface Fixture {
    game: WithSpies<Game, 'raiseEvent' | 'resolveGameAction' | 'addMessage' | 'promptForSelect' | 'markActionAsTaken'>;
    player: Player;
    dude: DudeCard;
    shootout: WithSpies<Shootout, 'isInShootout' | 'pickShooter'>;
    pendingShooter?: () => unknown;
}
import PossePrompt = require('../../server/game/gamesteps/shootout/shootoutposseprompt.js');
import ShooterPrompt = require('../../server/game/gamesteps/shootout/pickyershooterprompt.js');
import DudeCard = require('../../server/game/dudecard.js');

describe('Posse and shooter prompt compatibility', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.game = spyMethods(gameFixture(), ['raiseEvent', 'resolveGameAction', 'addMessage', 'promptForSelect', 'markActionAsTaken']);
        this.player = playerFixture(this.game);
        this.player.outfit = new OutfitCard(this.player, {type_code: 'outfit'});
        this.game.playersAndSpectators[this.player.name] = this.player;
        this.game.isSolo = () => false; this.game.getPlayersInFirstPlayerOrder = () => [this.player];
        this.dude = new DudeCard(this.player, {type_code: 'dude', bullets: 2, shooter: 'Stud'});
        this.dude.location = 'play area'; this.player.cardsInPlay = [this.dude];
        this.shootout = spyMethods(shootoutFixture(this.game, this.dude), ['isInShootout', 'pickShooter']);
        this.shootout.isInShootout.and.returnValue(true); this.game.shootout = this.shootout;
    });

    it('waits for a valid job posse before joining or completing', function(this: Fixture) {
        this.shootout.options.jobAbility = {...job(this.dude), posseCondition: () => false};
        const prompt = new PossePrompt(this.game, this.shootout, this.player);
        expect(prompt.formPosse(this.player, [])).toBe(true);
        expect(prompt.isComplete()).toBe(false);
        expect(prompt.activePromptTitle).toContain('does not pass Job condition');
        expect(this.game.resolveGameAction).not.toHaveBeenCalled();
        expect(this.game.markActionAsTaken).not.toHaveBeenCalled();
    });

    it('marks a valid job action and joins its leader before extra dudes', function(this: Fixture) {
        const context = actionContext(this.game, this.player, this.dude);
        this.shootout.options.jobAbility = job(this.dude, context);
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

    it('cancels a conditional job through its additional button', function(this: Fixture) {
        this.shootout.options.jobAbility = job(this.dude);
        const prompt = new PossePrompt(this.game, this.shootout, this.player);
        prompt.handleDefaultJoin();
        const properties = this.game.promptForSelect.calls.mostRecent().args[1];
        expect(properties.additionalButtons).toEqual([{text: 'Cancel', arg: 'cancel'}]);
        properties.onMenuCommand();
        expect(this.shootout.cancelled).toBe(true);
        expect(prompt.isComplete()).toBe(true);
    });

    it('defers shooter assignment to the chosen event handler', function(this: Fixture) {
        this.game.raiseEvent.and.callFake(<Payload extends object>(name: string, properties: Payload,
            handler?: (event: Event<Payload> & Payload) => unknown) => {
            if(name === 'onShooterPicked') {
                this.pendingShooter = () => defined(handler)(new Event(name, properties).withPayload());
            }
        });
        const prompt = new ShooterPrompt(this.game);
        prompt.pickShooter(this.player, this.dude);
        expect(this.shootout.pickShooter).not.toHaveBeenCalled();
        defined(this.pendingShooter)();
        expect(this.shootout.pickShooter).toHaveBeenCalledWith(this.dude);
        expect(prompt.isComplete()).toBe(true);
    });
});
