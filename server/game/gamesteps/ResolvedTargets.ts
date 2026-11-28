import ArrayHelpers = require('../../Array.js');
import type { NamedSelection, SelectedTarget, TargetName, TargetValue } from '../types/abilities.js';
const { flatten, flatMap } = ArrayHelpers;

/** Holds named card/player selections without assuming the complete engine types. */
class ResolvedTargets<Choices extends object = Record<string, unknown>, Player = unknown> {
    selections: NamedSelection<Choices, Player>[] = [];
    declare defaultTarget?: TargetValue<Choices[Extract<'target', keyof Choices>]>;

    anySelection(predicate: (selection: NamedSelection<Choices, Player>, index: number,
        selections: NamedSelection<Choices, Player>[]) => unknown) {
        return this.selections.some(predicate);
    }

    setSelections(selections?: NamedSelection<Choices, Player>[] | null): void {
        this.selections = selections || [];
    }

    updateTargets(): void {
        for(const selection of this.selections) {
            // Keep the legacy directly-addressable fields, but prevent a named
            // target from replacing the collection or its lifecycle methods.
            if(selection.name === 'selections' || selection.name === 'defaultTarget' || selection.name === '__proto__' ||
                Object.prototype.hasOwnProperty.call(ResolvedTargets.prototype, selection.name)) {
                throw new Error(`Reserved target name: ${selection.name}`);
            }
            Reflect.set(this, selection.name, selection.value);
            if(selection.name === 'target') {
                Reflect.set(this, 'defaultTarget', selection.value);
            }
        }
    }

    getTarget<Name extends Exclude<TargetName<Choices>, keyof ResolvedTargets | 'constructor' | '__proto__'>>(name: Name): TargetValue<Choices[Name]> {
        // updateTargets copies values from the correlated name/choice schema.
        // Missing or not-yet-updated targets retain undefined, as in legacy JS.
        return (Object.prototype.hasOwnProperty.call(this, name) ? Reflect.get(this, name) : undefined) as TargetValue<Choices[Name]>;
    }

    hasSingleTarget() {
        return this.selections.length === 1 && this.selections[0].targetingType === 'choose' &&
            !Array.isArray(this.selections[0].value);
    }

    hasTargets() {
        return this.selections.length !== 0;
    }

    getTargets(): Choices[keyof Choices][] {
        const targetingSelections = this.selections.filter((selection): selection is SelectedTarget<Choices, Player> =>
            selection.resolved && selection.hasValue() && selection.targetingType === 'choose');
        return flatten<Choices[keyof Choices]>(targetingSelections.map(selection => selection.value));
    }

    getTargetsForPlayer(player: Player): ResolvedTargets<Choices, Player> {
        const result = new ResolvedTargets<Choices, Player>();
        result.setSelections(this.selections.filter(selection => selection.choosingPlayer === player));
        result.updateTargets();
        return result;
    }

    getSelections() {
        return this.selections.filter(selection => selection.hasValue());
    }
    getSelectionsByName<Name extends TargetName<Choices>>(name: Name) {
        return this.getSelections().filter(selection => selection.name === name);
    }
    getSelectedCards(): Choices[keyof Choices][] {
        return flatMap<SelectedTarget<Choices, Player>, Choices[keyof Choices]>(
            this.getSelections(), selection => selection.value);
    }
    getSelectedCardsByName<Name extends TargetName<Choices>>(name: Name): Choices[Name][] {
        // Filtering by name narrows the union of differently named choices.
        return flatMap(this.getSelectionsByName(name), selection => selection.value) as Choices[Name][];
    }
}
export = ResolvedTargets;
