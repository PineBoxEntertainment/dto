// Pipeline input types stay generic until Game/Player/card classes are converted.
// A step pauses only on an explicit false; undefined means it has finished.
export type StepResult = boolean | void;
export type PromptMethod = string | null | undefined;
export type PromptId = string | null | undefined;
export type StepDebugInfo = string | PipelineDebugInfo | { [name: string]: StepDebugInfo | StepDebugInfo[] };
export interface PipelineDebugInfo {
    pipeline: StepDebugInfo[];
    queue: StepDebugInfo[];
}
export interface PipelineStep<Player = unknown, Card = unknown, MenuArg = unknown> {
    continue(): StepResult;
    onCardClicked(player: Player, card: Card): StepResult;
    onMenuCommand(player: Player, arg: MenuArg, method?: PromptMethod, promptId?: PromptId): StepResult;
    isCorrectPrompt(promptId?: PromptId): boolean;
    clearSelectedCards(player: Player): void;
    queueStep?(step: QueuedStep<Player, Card, MenuArg>): void;
    cancelStep?(): void;
    isComplete?(): boolean;
    getDebugInfo?(): StepDebugInfo;
    pipeline?: { getDebugInfo(): PipelineDebugInfo };
}
export type QueuedStep<Player = unknown, Card = unknown, MenuArg = unknown> =
    PipelineStep<Player, Card, MenuArg> | (() => PipelineStep<Player, Card, MenuArg>);
