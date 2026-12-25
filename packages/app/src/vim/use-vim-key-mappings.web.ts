import { useEffect } from "react";
import { Vim } from "@replit/codemirror-vim";
import { setComposerVimKeyMappings } from "@/composer/vim/host.web";
import { applyVimKeyMappings } from "./key-mappings";

/**
 * Maps the setting's key mappings on both vim engines whenever the setting changes: the file
 * editor's, which is the package's own, and the composer's, which is built for the first composer
 * that needs it.
 */
export function useVimKeyMappings(text: string): void {
  useEffect(() => {
    applyVimKeyMappings(Vim, text);
    setComposerVimKeyMappings(text);
  }, [text]);
}
