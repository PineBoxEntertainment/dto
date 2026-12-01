import type Game from '../../server/game/game.js';
import type Player from '../../server/game/player.js';
import type DrawCard from '../../server/game/drawcard.js';
import type {PlayTarget} from '../../server/game/types/standardPlay.js';
import {game as gameFixture, player as playerFixture, card as cardFixture} from '../helpers/fixtures.js';
import {spyMethods} from '../helpers/spies.js';
import {defined} from '../helpers/assertions.js';
import Event = require('../../server/game/event.js');
import DudeCard = require('../../server/game/dudecard.js');
import {actionContext} from '../helpers/actionContext.js';
import {immediateEvent} from '../helpers/immediateEvent.js';
import JobAction = require('../../server/game/jobaction.js');
import ThenClauseAbility = require('../../server/game/ThenClauseAbility.js');
import AbilityContext = require('../../server/game/AbilityContext.js');
import CardBeforeReaction = require('../../server/game/cardbeforereaction.js');
import CardTraitBeforeReaction = require('../../server/game/cardtraitbeforereaction.js');

function fixture() {
    const game = spyMethods(gameFixture(), ['addMessage', 'startShootout', 'resolveGameAction', 'raiseEvent', 'promptForSelect']);
    const player = playerFixture(game, 'owner');
    const card = new DudeCard(player, {title: 'job', type_code: 'dude'});
    card.location = 'play area'; card.hasKeyword = () => false;
    game.resolveGameAction.and.returnValue(new Event('resolved', {}));
    game.raiseEvent.and.callFake(immediateEvent);
    const success = jasmine.createSpy('success'); const fail = jasmine.createSpy('fail');
    const ability = new JobAction<PlayTarget, Player, Game, string, DrawCard>(game, card, {onSuccess: success, onFail: fail, handler: () => true});
    const context = ability.createContext(player);
    return {game, player, card, ability, context, success, fail};
}

describe('job and then-clause lifecycle', () => {
    it('retains the context, leader, mark, and usage when starting a job', () => {
        const {game, card, ability, context} = fixture();
        const mark = cardFixture(context.player); context.target = mark;
        ability.executeHandler(context);
        expect(ability.context).toBe(context);
        expect(ability.usage.useCount).toBe(1);
        expect(game.startShootout).toHaveBeenCalledWith(card, mark, context);
    });
    it('chooses an attached dude before prompting or using a paid leader', () => {
        const {card, ability, context, game} = fixture();
        card.getType = () => 'goods'; card.parent = new DudeCard(context.player, {type_code: 'dude'});
        context.costs.bootLeader = new DudeCard(context.player, {type_code: 'dude'});
        ability.executeHandler(context);
        expect(game.startShootout).toHaveBeenCalledWith(card.parent, undefined, context);
        expect(game.promptForSelect).not.toHaveBeenCalled();
    });
    it('uses a paid boot-leader cost for an action job', () => {
        const {card, ability, context, game} = fixture();
        card.getType = () => 'action'; const leader = new DudeCard(context.player, {type_code: 'dude'}); context.costs.bootLeader = leader;
        ability.executeHandler(context);
        expect(game.startShootout).toHaveBeenCalledWith(leader, undefined, context);
    });
    it('checks a prompted leader and records selection with the original context', () => {
        const {card, ability, context, game, player} = fixture();
        card.getType = () => 'outfit'; ability.executeHandler(context);
        const prompt = defined(game.promptForSelect.calls.mostRecent().args[1] as Parameters<Game['promptForSelect']>[1]);
        const condition = prompt.cardCondition;
        if(typeof condition !== 'function') {
            throw new Error('Expected a leader predicate');
        }
        const leader = new DudeCard(player, {type_code: 'dude'});
        leader.location = 'play area'; leader.canLeadJob = candidate => candidate === player;
        expect(condition(leader, undefined)).toBe(true);
        ability.leaderCondition = () => false;
        expect(condition(leader, undefined)).toBe(false);
        expect(defined(prompt.onSelect)(player, leader)).toBe(true);
        expect(game.startShootout).toHaveBeenCalledWith(leader, undefined, context);
    });
    it('records each job result once and allows another result after reset', () => {
        const {ability, card, context, success, fail} = fixture();
        ability.context = context; const job = {mark: card, leader: card};
        ability.setResult(true, job); ability.setResult(false, job);
        expect(success).toHaveBeenCalledWith(job, context);
        expect(fail).not.toHaveBeenCalled();
        ability.reset(); ability.setResult(false, job);
        expect(fail).toHaveBeenCalledWith(job, context);
    });
    it('marks cancelled jobs recorded and skips success/failure callbacks', () => {
        const {ability, card, success, fail, game} = fixture();
        ability.setResult(true, {cancelled: true, mark: card, leader: card});
        expect(ability.statusRecorded).toBe(true);
        expect(success).not.toHaveBeenCalled(); expect(fail).not.toHaveBeenCalled();
        expect(game.raiseEvent).not.toHaveBeenCalled();
    });
    it('preserves result calls without a prior execution context and postpones action marking for posse checks', () => {
        const {game, card, success} = fixture();
        const ability = new JobAction<PlayTarget, Player, Game, string, DrawCard>(game, card, {onSuccess: success, posseCondition: () => true});
        expect(ability.options.doNotMarkActionAsTaken).toBe(true);
        const job = {mark: card, leader: card}; ability.setResult(true, job);
        expect(success).toHaveBeenCalledWith(job, undefined);
    });
    it('creates then contexts with the same prototype and original parent/event identities', () => {
        const parent = actionContext(); const event = new Event('resolved', {});
        expect(event.resolved).toBe(true);
        const ability = new ThenClauseAbility<PlayTarget, Player, Game, ReturnType<typeof actionContext>, Event>({handler: () => true});
        const context = ability.createContext(parent, event);
        expect(Object.getPrototypeOf(context)).toBe(AbilityContext.prototype);
        expect(context.parentContext).toBe(parent); expect(context.event).toBe(event);
        expect(context.game).toBe(parent.game); expect(context.source).toBe(parent.source);
        expect(context.player).toBe(parent.player); expect(context.ability).toBe(ability);
        expect(ability.abilitySourceType).toBe('then'); expect(ability.isTriggeredAbility()).toBe(false);
    });
    it('preserves explicit then players, source types, and condition-only requirements', () => {
        const parent = actionContext(); const player = playerFixture(parent.game, 'other');
        const condition = jasmine.createSpy('condition').and.returnValue(true);
        const ability = new ThenClauseAbility<PlayTarget, Player, Game, ReturnType<typeof actionContext>, Event>({player, abilitySourceType: 'game', condition});
        const context = ability.createContext(parent, new Event('then', {})); ability.cannotBeUsed = true;
        expect(context.player).toBe(player); expect(ability.abilitySourceType).toBe('game');
        expect(ability.meetsRequirements(context)).toBe(true); expect(condition).toHaveBeenCalledWith(context);
        condition.and.returnValue(false); expect(ability.meetsRequirements(context)).toBe(false);
    });
    it('retains the before-reaction event types and trait distinction', () => {
        const {game, card} = fixture(); const properties = {when: {}, handler: () => true};
        const reaction = new CardBeforeReaction<PlayTarget, Player, Event, Game, string, DrawCard>(game, card, properties);
        const trait = new CardTraitBeforeReaction<PlayTarget, Player, Event, Game, string, DrawCard>(game, card, properties);
        expect(reaction.eventType).toBe('beforereaction'); expect(reaction.isTraitAbility()).toBe(false);
        expect(trait.eventType).toBe('traitbeforereaction'); expect(trait.isTraitAbility()).toBe(true);
    });
});
