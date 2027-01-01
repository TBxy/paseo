// The only entry point of the rich text module. Callers outside `rich-text/` import from
// "@/rich-text"; the `paseo/rich-text-boundary` lint rule enforces it.

export {
  createPromptLanguage,
  hasPromptCommandCandidate,
  insertPromptCompletion,
  promptCompletion,
  readPromptTokens,
  type PromptCommand,
  type PromptCommands,
  type PromptCompletion,
  type PromptLanguage,
  type PromptToken,
} from "./internal/grammar";
export { PromptEditor } from "./prompt/prompt-editor";
export { PromptText } from "./internal/prompt-text";
export { promptMatchRanges } from "./internal/prompt-match-ranges";
export { selectedPromptPills } from "./internal/selected-prompt-pills";
export type {
  PromptCursorStyle,
  PromptEditorAppearance,
  PromptModalEditing,
  PromptEditorHandle,
  PromptEditorProps,
  PromptKeyEvent,
  PromptLocalFile,
  PromptPaste,
  PromptPastedFile,
  PromptReplaceOptions,
  PromptReservedKey,
  PromptSelection,
  PromptSnapshot,
  PromptTextProps,
} from "./prompt/types";
