export interface TextDefinitionAction {
    isEventListeningLocation(location: string): boolean;
    registerEvents(): void;
    unregisterEvents(): void;
}
export interface TextDefinitionCard<Properties, Action> {
    location: string;
    action(properties: Properties): Action | void;
    abilities: {actions: Action[]};
}
export interface NullController {
    id: string | number;
    equals(other: unknown): boolean | null | undefined;
}
export interface AdjacencyEffect {
    source: unknown;
    type: string;
}
