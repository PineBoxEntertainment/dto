import Effects = require('./effects.js');
import Costs = require('./costs.js');
import AbilityUsage = require('./abilityusage.js');

const AbilityDsl = {
    usage: AbilityUsage,
    effects: Effects,
    costs: Costs
};

export = AbilityDsl;
