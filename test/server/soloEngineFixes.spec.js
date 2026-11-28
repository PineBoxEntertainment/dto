const EventEmitter = require('events');
const Automaton = require('../../server/game/Solo/automaton.js');
const DudeCard = require('../../server/game/dudecard.js');
const BaseArchetype = require('../../server/game/Solo/Archetypes/BaseArchetype.js');

describe('Solo decision fixes', function() {
    it('passes the participating automaton into simulated join-ability checks', function() {
        const game = new EventEmitter();
        const player = new Automaton(game, {username: 'automaton', settings: {timerSettings: {}}});
        player.outfit = {uuid: 'home'};
        const dude = new DudeCard(player, {code: 'dude', type_code: 'dude'});
        spyOn(dude, 'requirementsToJoinPosse').and.returnValue({canJoin: true, needToBoot: false});
        spyOn(dude, 'hasAbilityForType').and.returnValue(false);
        spyOn(BaseArchetype, 'hasEnabledAbilityOfType').and.returnValue(false);
        game.shootout = {gamelocation: 'townsquare'};
        game.simulateShootout = () => ({findCardInPlayByUuid: () => dude});
        player.decisionEngine.conditionTables.orderByTargetPriorities([dude], 'dude', 'current', 'joinPosse');
        expect(BaseArchetype.hasEnabledAbilityOfType).toHaveBeenCalledWith(player, dude, 'shootout:join');
    });

    it('passes a mark location identifier into a prospective shootout simulation', function() {
        const game = new EventEmitter();
        const player = new Automaton(game, {username: 'automaton', settings: {timerSettings: {}}});
        player.outfit = {uuid: 'home'};
        const dude = new DudeCard(player, {code: 'dude', type_code: 'dude'});
        const mark = new DudeCard(player, {code: 'mark', type_code: 'dude'});
        mark.location = 'play area';
        mark.gamelocation = 'townsquare';
        spyOn(dude, 'requirementsToJoinPosse').and.returnValue({canJoin: true, needToBoot: false});
        spyOn(dude, 'hasAbilityForType').and.returnValue(false);
        spyOn(BaseArchetype, 'hasEnabledAbilityOfType').and.returnValue(false);
        game.simulateShootout = jasmine.createSpy('simulation').and.returnValue({findCardInPlayByUuid: () => dude});
        player.decisionEngine.conditionTables.orderByTargetPriorities([dude], 'dude', 'current', 'chooseLeader', {mark});
        expect(game.simulateShootout).toHaveBeenCalledWith('shootout plays', 'townsquare');
    });
});
