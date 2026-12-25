import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { Vim, getCM, vim } from "@replit/codemirror-vim";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it } from "vitest";
import { applyVimKeyMappings } from "./key-mappings";

// The key mappings of the setting on the file editor's vim engine, the package's own, typed down
// the real editor. The composer's engine is covered where the composer's vim layer is.

let view: EditorView | null = null;

/** Whether the editor's vim state is in Insert mode. */
function insertMode(): boolean {
  const cm = view && getCM(view);
  if (!cm?.state.vim) throw new Error("The editor has no vim state");
  return cm.state.vim.insertMode;
}

afterEach(() => {
  view?.destroy();
  view = null;
  applyVimKeyMappings(Vim, "");
});

describe("vim key mappings on the file editor", () => {
  it("maps an Insert-mode key sequence, and unmapps it when the setting drops it", async () => {
    applyVimKeyMappings(Vim, "inoremap jk <Esc>");
    const parent = document.createElement("div");
    document.body.append(parent);
    view = new EditorView({
      parent,
      state: EditorState.create({ doc: "ab", extensions: [vim()] }),
    });
    await userEvent.click(view.contentDOM);
    await userEvent.keyboard("i");
    expect(insertMode()).toBe(true);

    // `jk` leaves Insert mode and inserts nothing.
    await userEvent.keyboard("jk");
    expect(insertMode()).toBe(false);
    expect(view?.state.doc.toString()).toBe("ab");

    // Without the mapping, `jk` is text again.
    applyVimKeyMappings(Vim, "");
    await userEvent.keyboard("i");
    await userEvent.keyboard("jk");
    const typed = view?.state.doc.toString() ?? "";
    expect(typed).toHaveLength(4);
    expect(typed).toContain("jk");
    expect(insertMode()).toBe(true);
  });
});
