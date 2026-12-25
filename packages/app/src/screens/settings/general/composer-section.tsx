import { useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SettingsCard, SettingsInput, SettingsRow, SettingsSection } from "@/components/settings";
import { Switch } from "@/components/ui/switch";
import { useAppSettings } from "@/hooks/use-settings";
import { useHardwareKeyboardPresent, supportsConfigurableComposerSendKeys } from "@/keyboard";
import { isWeb } from "@/constants/platform";
import { parseVimKeyMappings } from "@/vim/key-mappings";

/**
 * The composer's settings. Vim editing exists on web and desktop, so the section is web only.
 */
export function ComposerSection() {
  return isWeb ? <ComposerVimSection /> : null;
}

function ComposerVimSection() {
  const { t } = useTranslation();
  const { settings, updateSettings } = useAppSettings();
  const shortcutsAvailable = useHardwareKeyboardPresent() && supportsConfigurableComposerSendKeys;
  const changeVim = useCallback(
    (composerVimKeybindings: boolean) => void updateSettings({ composerVimKeybindings }),
    [updateSettings],
  );
  const changeMappings = useCallback(
    (vimKeyMappings: string) => void updateSettings({ vimKeyMappings }),
    [updateSettings],
  );
  // The mappings serve both vim modes, so the row shows with either switch; what is not a mapping
  // is said under the field, as the engines will not have it either.
  const showMappings = settings.composerVimKeybindings || settings.vimKeybindings;
  const invalid = useMemo(
    () => parseVimKeyMappings(settings.vimKeyMappings).invalid,
    [settings.vimKeyMappings],
  );
  // After the hooks: keyboard presence can change while the section is mounted.
  if (!shortcutsAvailable) return null;
  return (
    <SettingsSection title={t("settings.general.composer")}>
      <SettingsCard>
        <SettingsRow
          label={t("settings.general.composerVimKeybindings")}
          hint={t("settings.general.composerVimHint")}
        >
          <Switch
            value={settings.composerVimKeybindings}
            onValueChange={changeVim}
            accessibilityLabel={t("settings.general.composerVimKeybindings")}
            testID="composer-vim-keybindings-toggle"
          />
        </SettingsRow>
        {showMappings ? (
          <SettingsInput
            label={t("settings.general.vimKeyMappings")}
            hint={t("settings.general.vimKeyMappingsHint")}
            error={
              invalid.length > 0
                ? t("settings.general.vimKeyMappingsInvalid", { lines: invalid.join(", ") })
                : undefined
            }
            initialValue={settings.vimKeyMappings}
            onChangeText={changeMappings}
            placeholder="inoremap jk <Esc>"
            testID="vim-key-mappings-input"
          />
        ) : null}
      </SettingsCard>
    </SettingsSection>
  );
}
