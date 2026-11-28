const JobAction = require('../../server/game/jobaction.js');
const ThenClauseAbility = require('../../server/game/ThenClauseAbility.js');
const AbilityContext = require('../../server/game/AbilityContext.js');
const CardBeforeReaction = require('../../server/game/cardbeforereaction.js');
const CardTraitBeforeReaction = require('../../server/game/cardtraitbeforereaction.js');

function fixture() {
    const player = {name: 'owner'};
    const card = {title: 'job', location: 'play area', getType: () => 'dude', hasKeyword: () => false};
    const game = {addMessage: jasmine.createSpy('message'), startShootout: jasmine.createSpy('shootout'),
        resolveGameAction: () => ({thenExecute: () => {}}),
        raiseEvent: jasmine.createSpy('event').and.callFake((name, params, handler) => handler(params)),
        promptForSelect: jasmine.createSpy('select')};
    const success = jasmine.createSpy('success'); const fail = jasmine.createSpy('fail');
    const ability = new JobAction(game, card, {onSuccess: success, onFail: fail, handler: () => true});
    const context = ability.createContext(player);
    return {game, player, card, ability, context, success, fail};
}

describe('job and then-clause lifecycle', () => {
    it('retains the context, leader, mark, and usage when starting a job', () => {
        const {game, card, ability, context} = fixture();
        const mark = {}; context.target = mark;
        ability.executeHandler(context);
        expect(ability.context).toBe(context);
        expect(ability.usage.useCount).toBe(1);
        expect(game.startShootout).toHaveBeenCalledWith(card, mark, context);
    });
    it('chooses an attached dude before prompting or using a paid leader', () => {
        const {card, ability, context, game} = fixture();
        card.getType = () => 'goods'; card.parent = {getType: () => 'dude'};
        context.costs.bootLeader = {};
        ability.executeHandler(context);
        expect(game.startShootout).toHaveBeenCalledWith(card.parent, undefined, context);
        expect(game.promptForSelect).not.toHaveBeenCalled();
    });
    it('uses a paid boot-leader cost for an action job', () => {
        const {card, ability, context, game} = fixture();
        card.getType = () => 'action'; const leader = {}; context.costs.bootLeader = leader;
        ability.executeHandler(context);
        expect(game.startShootout).toHaveBeenCalledWith(leader, undefined, context);
    });
    it('checks a prompted leader and records selection with the original context', () => {
        const {card, ability, context, game, player} = fixture();
        card.getType = () => 'outfit'; ability.executeHandler(context);
        const prompt = game.promptForSelect.calls.mostRecent().args[1];
        const leader = {location: 'play area', getType: () => 'dude', canLeadJob: candidate => candidate === player};
        expect(prompt.cardCondition(leader)).toBe(true);
        ability.leaderCondition = () => false;
        expect(prompt.cardCondition(leader)).toBe(false);
        expect(prompt.onSelect(player, leader)).toBe(true);
        expect(game.startShootout).toHaveBeenCalledWith(leader, undefined, context);
    });
    it('records each job result once and allows another result after reset', () => {
        const {ability, context, success, fail} = fixture();
        ability.context = context; const job = {mark: {}};
        ability.setResult(true, job); ability.setResult(false, job);
        expect(success).toHaveBeenCalledWith(job, context);
        expect(fail).not.toHaveBeenCalled();
        ability.reset(); ability.setResult(false, job);
        expect(fail).toHaveBeenCalledWith(job, context);
    });
    it('marks cancelled jobs recorded and skips success/failure callbacks', () => {
        const {ability, success, fail, game} = fixture();
        ability.setResult(true, {cancelled: true, mark: {}});
        expect(ability.statusRecorded).toBe(true);
        expect(success).not.toHaveBeenCalled(); expect(fail).not.toHaveBeenCalled();
        expect(game.raiseEvent).not.toHaveBeenCalled();
    });
    it('preserves result calls without a prior execution context and postpones action marking for posse checks', () => {
        const {game, card, success} = fixture();
        const ability = new JobAction(game, card, {onSuccess: success, posseCondition: () => true});
        expect(ability.options.doNotMarkActionAsTaken).toBe(true);
        const job = {mark: {}}; ability.setResult(true, job);
        expect(success).toHaveBeenCalledWith(job, undefined);
    });
    it('creates then contexts with the same prototype and original parent/event identities', () => {
        const parent = {game: {}, player: {}, source: {}}; const event = {resolved: true};
        const ability = new ThenClauseAbility({handler: () => true});
        const context = ability.createContext(parent, event);
        expect(Object.getPrototypeOf(context)).toBe(AbilityContext.prototype);
        expect(context.parentContext).toBe(parent); expect(context.event).toBe(event);
        expect(context.game).toBe(parent.game); expect(context.source).toBe(parent.source);
        expect(context.player).toBe(parent.player); expect(context.ability).toBe(ability);
        expect(ability.abilitySourceType).toBe('then'); expect(ability.isTriggeredAbility()).toBe(false);
    });
    it('preserves explicit then players, source types, and condition-only requirements', () => {
        const player = {}; const parent = {game: {}, player: {}, source: {}};
        const condition = jasmine.createSpy('condition').and.returnValue(true);
        const ability = new ThenClauseAbility({player, abilitySourceType: 'game', condition});
        const context = ability.createContext(parent, {}); ability.cannotBeUsed = true;
        expect(context.player).toBe(player); expect(ability.abilitySourceType).toBe('game');
        expect(ability.meetsRequirements(context)).toBe(true); expect(condition).toHaveBeenCalledWith(context);
        condition.and.returnValue(false); expect(ability.meetsRequirements(context)).toBe(false);
    });
    it('retains the before-reaction event types and trait distinction', () => {
        const {game, card} = fixture(); const properties = {when: {}, handler: () => true};
        const reaction = new CardBeforeReaction(game, card, properties);
        const trait = new CardTraitBeforeReaction(game, card, properties);
        expect(reaction.eventType).toBe('beforereaction'); expect(reaction.isTraitAbility()).toBe(false);
        expect(trait.eventType).toBe('traitbeforereaction'); expect(trait.isTraitAbility()).toBe(true);
    });
});
