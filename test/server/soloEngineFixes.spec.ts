import {game as gameFixture} from '../helpers/fixtures.js';
import {spyMethods} from '../helpers/spies.js';

import Automaton = require('../../server/game/Solo/automaton.js');
import DudeCard = require('../../server/game/dudecard.js');
import OutfitCard = require('../../server/game/outfitcard.js');

import {shootout} from '../helpers/shootout.js';
import BaseArchetype = require('../../server/game/Solo/Archetypes/BaseArchetype.js');

describe('Solo decision fixes', function() {
    it('passes the participating automaton into simulated join-ability checks', function() {
        const game = spyMethods(gameFixture(), ['simulateShootout', 'findCardInPlayByUuid']);
        const player = new Automaton(game, {username: 'automaton', settings: {timerSettings: {}}});
        player.outfit = new OutfitCard(player, {type_code: 'outfit'});
        game.playersAndSpectators[player.name] = player;
        const dude = new DudeCard(player, {code: 'dude', type_code: 'dude'});
        spyOn(dude, 'requirementsToJoinPosse').and.returnValue({canJoin: true, needToBoot: false});
        spyOn(dude, 'hasAbilityForType').and.returnValue(false);
        spyOn(BaseArchetype, 'hasEnabledAbilityOfType').and.returnValue(false);
        game.shootout = shootout(game, dude);
        game.shootout.gamelocation = 'townsquare';
        game.findCardInPlayByUuid.and.returnValue(dude);
        game.simulateShootout.and.returnValue(game);
        player.decisionEngine.conditionTables.orderByTargetPriorities([dude], 'dude', 'current', 'joinPosse');
        expect(BaseArchetype.hasEnabledAbilityOfType).toHaveBeenCalledWith(player, dude, 'shootout:join');
    });

    it('passes a mark location identifier into a prospective shootout simulation', function() {
        const game = spyMethods(gameFixture(), ['simulateShootout', 'findCardInPlayByUuid']);
        const player = new Automaton(game, {username: 'automaton', settings: {timerSettings: {}}});
        player.outfit = new OutfitCard(player, {type_code: 'outfit'});
        game.playersAndSpectators[player.name] = player;
        const dude = new DudeCard(player, {code: 'dude', type_code: 'dude'});
        const mark = new DudeCard(player, {code: 'mark', type_code: 'dude'});
        mark.location = 'play area';
        mark.gamelocation = 'townsquare';
        spyOn(dude, 'requirementsToJoinPosse').and.returnValue({canJoin: true, needToBoot: false});
        spyOn(dude, 'hasAbilityForType').and.returnValue(false);
        spyOn(BaseArchetype, 'hasEnabledAbilityOfType').and.returnValue(false);
        game.findCardInPlayByUuid.and.returnValue(dude);
        game.simulateShootout.and.returnValue(game);
        player.decisionEngine.conditionTables.orderByTargetPriorities([dude], 'dude', 'current', 'chooseLeader', {mark});
        expect(game.simulateShootout).toHaveBeenCalledWith('shootout plays', 'townsquare');
    });
});
