import type { AbilityMessageContext, AbilityMessageProperties, AbilityMessageSpec, AbilityMessageOutput,
    AbilityMessageOutputter, AbilityMessageArg } from './types/abilities.js';

class AbilityMessage<Context extends AbilityMessageContext = AbilityMessageContext> implements AbilityMessageOutput<Context> {
    args: AbilityMessageArg<Context>[];
    format: string;
    type: string;
    static create<Context extends AbilityMessageContext = AbilityMessageContext>(formatOrProperties?: AbilityMessageSpec<Context>): AbilityMessageOutput<Context> {
        class NullValue {
            output(_outputter: AbilityMessageOutputter, _context: Context): void {
                // no-op.
            }
        }

        class FunctionAdapter {
            constructor(private outputFunc: (context: Context) => unknown) {}

            output(_outputter: AbilityMessageOutputter, context: Context): void {
                this.outputFunc(context);
            }
        }

        if(!formatOrProperties) {
            return new NullValue();
        }

        if(typeof(formatOrProperties) === 'function') {
            return new FunctionAdapter(formatOrProperties);
        }

        if(typeof(formatOrProperties) === 'string') {
            return new AbilityMessage<Context>({ format: formatOrProperties });
        }

        return new AbilityMessage<Context>(formatOrProperties);
    }

    constructor(properties: AbilityMessageProperties<Context>) {
        this.args = this.createArgs(properties.format, properties.args || {});
        this.format = this.translateNamedArgs(properties.format, this.args);
        this.type = properties.type || 'message';

        this.validateNamedArgs(properties.format, this.args);
    }

    translateNamedArgs(format: string, args: AbilityMessageArg<Context>[]): string {
        let result = format;
        let index = 0;

        for(const arg of args) {
            result = result.replace(new RegExp(`\\{${arg.name}\\}`, 'g'), `{${index}}`);
            ++index;
        }

        return result;
    }

    validateNamedArgs(format: string, args: AbilityMessageArg<Context>[]): void {
        const definedArgNames = args.map(arg => arg.name);
        const usedArgNames = this.getUsedArgNames(format);
        const undefinedArgNames = usedArgNames.filter(argName => !definedArgNames.includes(argName));

        if(undefinedArgNames.length !== 0) {
            throw new Error(`Undefined argument names for ability message: ${ undefinedArgNames.join(', ') }`);
        }
    }

    getUsedArgNames(format: string): string[] {
        const result = [];
        const namedArgRegex = /{(\w+)}/g;
        let match;

        while((match = namedArgRegex.exec(format)) !== null) {
            result.push(match[1]);
        }

        return result;
    }

    createArgs(format: string, customArgsHash: Record<string, (context: Context) => unknown>): AbilityMessageArg<Context>[] {
        const standardArgs: AbilityMessageArg<Context>[] = [
            { name: 'player', getValue: context => context.player },
            { name: 'source', getValue: context => context.source },
            { name: 'target', getValue: context => context.target }
        ];
        const optionalArgs = this.getOptionalArgs(format);
        const targetSelectionArgs = this.getTargetSelectionArgs(format);
        const customArgs = Object.entries(customArgsHash).map(([name, getValue]) => ({ name, getValue }));

        return standardArgs.concat(optionalArgs).concat(targetSelectionArgs).concat(customArgs);
    }

    getOptionalArgs(format: string): AbilityMessageArg<Context>[] {
        const optionalArgTypes: AbilityMessageArg<Context>[] = [
            { name: 'opponent', getValue: context => context.opponent },
            { name: 'chosenPlayer', getValue: context => context.chosenPlayer },
            { name: 'searchTarget', getValue: context => context.searchTarget }
        ];

        return optionalArgTypes.filter(argType => format.includes(`{${argType.name}}`));
    }

    getTargetSelectionArgs(format: string): AbilityMessageArg<Context>[] {
        const args: AbilityMessageArg<Context>[] = [];
        const regex = /{targetSelection\.(\w+)}/g;
        let match;
        while((match = regex.exec(format)) !== null) {
            const property = match[1];
            args.push({
                name: `targetSelection.${property}`,
                getValue: context => context.currentTargetSelection && Reflect.get(context.currentTargetSelection, property)
            });
        }

        return args;
    }

    output(outputter: AbilityMessageOutputter, context: Context): void {
        const args = this.generateArgValues(context);

        if(this.type === 'message') {
            outputter.addMessage(this.format, ...args);
        } else {
            outputter.addAlert(this.type, this.format, ...args);
        }
    }

    generateArgValues(context: Context): unknown[] {
        return this.args.map(arg => arg.getValue(context));
    }
}

export = AbilityMessage;
