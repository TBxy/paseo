/**
 * Vim key mappings for both editors' vim modes, the file editor's and the composer's, from one
 * setting: lines as `:map` writes them, `inoremap jk <Esc>` among them, separated by newlines or
 * commas. Each engine offers the same four calls, and each remembers what was mapped on it, so a
 * change to the setting replaces the mappings rather than stacking on them.
 */

/** The calls of a vim engine that map keys, as `@replit/codemirror-vim` and its core expose them. */
export interface VimMappingEngine {
  map(lhs: string, rhs: string, ctx?: string): void;
  noremap(lhs: string, rhs: string, ctx?: string): void;
  unmap(lhs: string, ctx?: string): void;
}

export type VimMappingMode = "normal" | "insert" | "visual";

export interface VimKeyMapping {
  lhs: string;
  rhs: string;
  /** Left out for `map` and `noremap`, which take Normal and Visual mode together. */
  mode?: VimMappingMode;
  noremap: boolean;
}

/** The mode a command's prefix names; `o` is operator-pending, which these engines do not map. */
const MODES: Record<string, VimMappingMode | "unsupported" | undefined> = {
  n: "normal",
  i: "insert",
  v: "visual",
  x: "visual",
  s: "visual",
  o: "unsupported",
};

const COMMAND = /^(n|i|v|x|s|o)?(nore)?map(!)?$/;

export interface ParsedVimKeyMappings {
  mappings: VimKeyMapping[];
  /** The pieces of the text that are not mappings, as written. */
  invalid: string[];
}

/** Reads the setting's text. A quote starts a comment, as in a `.vimrc`. */
export function parseVimKeyMappings(text: string): ParsedVimKeyMappings {
  const mappings: VimKeyMapping[] = [];
  const invalid: string[] = [];
  for (const piece of text.split(/[\n,]/)) {
    const line = piece.replace(/"[^\n]*$/, "").trim();
    if (!line) continue;
    const match = /^(\S+)\s+(\S+)\s+(.+?)\s*$/.exec(line);
    const command = match?.[1].toLowerCase();
    if (!match || !command || !COMMAND.test(command)) {
      invalid.push(line);
      continue;
    }
    const [, prefix, nore, bang] = /^(n|i|v|x|s|o)?(nore)?map(!)?$/.exec(command) ?? [];
    const mode = bang ? "insert" : MODES[prefix ?? ""];
    if (mode === "unsupported") {
      invalid.push(line);
      continue;
    }
    // `map!` maps in Insert mode, recursively; only `noremap!` does not remap.
    mappings.push({ lhs: match[2], rhs: match[3], mode, noremap: Boolean(nore) });
  }
  return { mappings, invalid };
}

/** What an earlier call mapped on an engine, to unmap before the next call maps. */
const applied = new WeakMap<object, VimKeyMapping[]>();

/**
 * Maps on `engine` what `text` maps, after unmapping what an earlier call did, and returns the
 * pieces of the text that are not mappings or that the engine refused.
 */
export function applyVimKeyMappings(engine: VimMappingEngine, text: string): string[] {
  for (const mapping of applied.get(engine) ?? []) {
    try {
      engine.unmap(mapping.lhs, mapping.mode);
    } catch {
      // A mapping the engine has already dropped can stay dropped.
    }
  }
  const { mappings, invalid } = parseVimKeyMappings(text);
  const mapped: VimKeyMapping[] = [];
  for (const mapping of mappings) {
    try {
      if (mapping.noremap) engine.noremap(mapping.lhs, mapping.rhs, mapping.mode);
      else engine.map(mapping.lhs, mapping.rhs, mapping.mode);
      mapped.push(mapping);
    } catch {
      invalid.push(`${mapping.lhs} ${mapping.rhs}`);
    }
  }
  applied.set(engine, mapped);
  return invalid;
}
