import { describe, expect, it } from "vitest";
import {
  type VimKeyMapping,
  type VimMappingEngine,
  applyVimKeyMappings,
  parseVimKeyMappings,
} from "./key-mappings";

/** An engine that records its mapping calls and refuses the left-hand sides it is told to. */
function fakeEngine(refuses: string[] = []) {
  const calls: string[] = [];
  const engine: VimMappingEngine & { calls: string[] } = {
    calls,
    map: (lhs, rhs, ctx) => {
      if (refuses.includes(lhs)) throw new Error(lhs);
      calls.push(`map ${lhs} ${rhs} ${ctx ?? "-"}`);
    },
    noremap: (lhs, rhs, ctx) => {
      if (refuses.includes(lhs)) throw new Error(lhs);
      calls.push(`noremap ${lhs} ${rhs} ${ctx ?? "-"}`);
    },
    unmap: (lhs, ctx) => {
      calls.push(`unmap ${lhs} ${ctx ?? "-"}`);
    },
  };
  return engine;
}

const plain = ({ lhs, rhs, mode, noremap }: VimKeyMapping) => ({ lhs, rhs, mode, noremap });

describe("vim key mappings", () => {
  it("reads :map-style lines, with their modes, and what is not a mapping", () => {
    const { mappings, invalid } = parseVimKeyMappings(
      [
        "inoremap jk <Esc>",
        'nnoremap <C-s> :w<CR> " save',
        "imap jj <Esc>",
        "vnoremap > >gv",
        "xmap < <gv",
        "noremap! kk <Esc>",
        "map! yy <Esc>",
        "noremap Y y$",
        "smap x d",
        "omap w iw",
        "set mapleader=\\",
        "noremap",
      ].join("\n"),
    );
    expect(mappings.map(plain)).toEqual([
      { lhs: "jk", rhs: "<Esc>", mode: "insert", noremap: true },
      { lhs: "<C-s>", rhs: ":w<CR>", mode: "normal", noremap: true },
      { lhs: "jj", rhs: "<Esc>", mode: "insert", noremap: false },
      { lhs: ">", rhs: ">gv", mode: "visual", noremap: true },
      { lhs: "<", rhs: "<gv", mode: "visual", noremap: false },
      { lhs: "kk", rhs: "<Esc>", mode: "insert", noremap: true },
      // `map!` maps in Insert mode, recursively.
      { lhs: "yy", rhs: "<Esc>", mode: "insert", noremap: false },
      // Without a mode, a mapping is for Normal and Visual mode together.
      { lhs: "Y", rhs: "y$", mode: undefined, noremap: true },
      { lhs: "x", rhs: "d", mode: "visual", noremap: false },
    ]);
    // Operator-pending mappings have no mode here, and these lines are no mappings at all.
    expect(invalid).toEqual(["omap w iw", "set mapleader=\\", "noremap"]);
  });

  it("takes commas as separators, as a single-line settings field gives them", () => {
    const { mappings, invalid } = parseVimKeyMappings("inoremap jk <Esc>, nnoremap <C-e> $ ,, ");
    expect(mappings.map(plain)).toEqual([
      { lhs: "jk", rhs: "<Esc>", mode: "insert", noremap: true },
      { lhs: "<C-e>", rhs: "$", mode: "normal", noremap: true },
    ]);
    expect(invalid).toEqual([]);
  });

  it("maps what the text maps, and a change replaces the earlier mappings", () => {
    const engine = fakeEngine();
    expect(applyVimKeyMappings(engine, "inoremap jk <Esc>")).toEqual([]);
    expect(applyVimKeyMappings(engine, "inoremap jk <Esc>, nnoremap <C-e> $")).toEqual([]);
    expect(engine.calls).toEqual([
      "noremap jk <Esc> insert",
      "unmap jk insert",
      "noremap jk <Esc> insert",
      "noremap <C-e> $ normal",
    ]);
    expect(applyVimKeyMappings(engine, "")).toEqual([]);
    expect(engine.calls.slice(-2)).toEqual(["unmap jk insert", "unmap <C-e> normal"]);
  });

  it("reports what the engine refuses, and keeps the rest mapped", () => {
    const engine = fakeEngine(["<C-e>"]);
    expect(applyVimKeyMappings(engine, "inoremap jk <Esc>, nnoremap <C-e> $, nonsense")).toEqual([
      "nonsense",
      "<C-e> $",
    ]);
    expect(engine.calls).toEqual(["noremap jk <Esc> insert"]);
  });
});
