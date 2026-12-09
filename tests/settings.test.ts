import { describe, expect, it } from "vitest";
import {
  CURRENT_SCHEMA_VERSION,
  DEFAULT_SETTINGS,
  migrateAndMergeSettings,
  resolveFontFamily,
} from "../src/settings";

describe("migrateAndMergeSettings", () => {
  it("returns clean defaults for null or invalid inputs", () => {
    expect(migrateAndMergeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(migrateAndMergeSettings("invalid")).toEqual(DEFAULT_SETTINGS);
    expect(migrateAndMergeSettings([1, 2, 3])).toEqual(DEFAULT_SETTINGS);
  });

  it("migrates legacy v1 data.json into v2 desktop and focus profiles", () => {
    const legacyV1 = {
      enabled: true,
      ui: {
        hideRibbon: true,
        hideTabs: false,
        hideStatusBar: true,
        hideFileHeader: true,
        hideSideDockLeft: true,
        hideSideDockRight: false,
        fullScreen: true,
        hideTitle: true,
      },
      typewriter: {
        enabled: true,
        offset: 0.45,
      },
      sentenceFade: {
        enabled: false,
        opacity: 0.35,
      },
      textScaling: {
        enabled: true,
        fontSize: 26,
        fontFamily: "Menlo",
        uniformTextSize: false,
      },
      maxChars: {
        maxChars: 80,
      },
      editor: {
        useSourceMode: false,
      },
    };

    const migrated = migrateAndMergeSettings(legacyV1);
    expect(migrated.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(migrated.enabled).toBe(true);
    expect(migrated.desktop.ui.hideTabs).toBe(false);
    expect(migrated.desktop.ui.fullScreen).toBe(true);
    expect(migrated.desktop.typewriter.offset).toBe(0.45);
    expect(migrated.desktop.typography.fontSize).toBe(26);
    expect(migrated.desktop.typography.fontPreset).toBe("custom");
    expect(migrated.desktop.typography.customFontFamily).toBe("Menlo");
    expect(migrated.desktop.typography.uniformTextSize).toBe(false);
    expect(migrated.desktop.typography.maxChars).toBe(80);
    expect(migrated.focus.scope).toBe("off");
    expect(migrated.focus.dimmedOpacity).toBe(0.35);
    expect(migrated.editor.useSourceMode).toBe(false);
    // Mobile retains sensible mobile defaults
    expect(migrated.mobile.typography.fontSize).toBe(17);
  });

  it("deep merges partial v2 settings and clamps out-of-range numbers", () => {
    const partialV2 = {
      schemaVersion: 2,
      mobile: {
        typography: {
          fontPreset: "ia-quattro",
          fontSize: 999,
        },
        ui: {
          hideNavbar: false,
        },
      },
      focus: {
        scope: "paragraph",
        dimmedOpacity: -5,
      },
      editor: {
        accentCaretColor: "#ff0000; background: red",
      },
    };

    const merged = migrateAndMergeSettings(partialV2);
    expect(merged.mobile.typography.fontPreset).toBe("ia-quattro");
    expect(merged.mobile.typography.fontSize).toBe(72);
    expect(merged.mobile.typography.lineHeight).toBe(
      DEFAULT_SETTINGS.mobile.typography.lineHeight,
    );
    expect(merged.mobile.ui.hideNavbar).toBe(false);
    expect(merged.mobile.ui.hideViewHeader).toBe(true);
    expect(merged.focus.scope).toBe("paragraph");
    expect(merged.focus.dimmedOpacity).toBe(0);
    // Rejects unsafe CSS injection strings
    expect(merged.editor.accentCaretColor).toBe(
      DEFAULT_SETTINGS.editor.accentCaretColor,
    );
  });
});

describe("resolveFontFamily", () => {
  it("resolves built-in presets and custom font families safely", () => {
    const mono = resolveFontFamily(DEFAULT_SETTINGS.desktop.typography);
    expect(mono).toContain("iA Writer Mono");

    const custom = resolveFontFamily({
      ...DEFAULT_SETTINGS.desktop.typography,
      fontPreset: "custom",
      customFontFamily: "Georgia, serif",
    });
    expect(custom).toBe("Georgia, serif");

    const emptyCustom = resolveFontFamily({
      ...DEFAULT_SETTINGS.desktop.typography,
      fontPreset: "custom",
      customFontFamily: "",
    });
    expect(emptyCustom).toContain("iA Writer Mono");
  });
});
