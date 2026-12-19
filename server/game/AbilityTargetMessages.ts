import AbilityMessage = require('./AbilityMessage.js');
import type { AbilityMessageContext, AbilityMessageOutput, AbilityMessageOutputter, AbilityTargetMessageProperties } from './types/abilities.js';

class AbilityTargetMessages<Context extends AbilityMessageContext = AbilityMessageContext> {
    selected: AbilityMessageOutput<Context>;
    unable: AbilityMessageOutput<Context>;
    noneSelected: AbilityMessageOutput<Context>;
    skipped: AbilityMessageOutput<Context>;
    constructor(properties: AbilityTargetMessageProperties<Context>) {
        const messages = properties.messages || { selected: properties.message };
        this.selected = AbilityMessage.create(messages.selected);
        this.unable = AbilityMessage.create(messages.unable);
        this.noneSelected = AbilityMessage.create(messages.noneSelected);
        this.skipped = AbilityMessage.create(messages.skipped);
    }

    outputSelected(outputter: AbilityMessageOutputter, context: Context): void {
        this.selected.output(outputter, context);
    }

    outputUnable(outputter: AbilityMessageOutputter, context: Context): void {
        this.unable.output(outputter, context);
    }

    outputNoneSelected(outputter: AbilityMessageOutputter, context: Context): void {
        this.noneSelected.output(outputter, context);
    }

    outputSkipped(outputter: AbilityMessageOutputter, context: Context): void {
        this.skipped.output(outputter, context);
    }
}

export = AbilityTargetMessages;
