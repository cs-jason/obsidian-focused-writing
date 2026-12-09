export type FocusScope = "off" | "sentence" | "paragraph";

export type FontPreset =
  | "ia-mono"
  | "ia-duo"
  | "ia-quattro"
  | "system-mono"
  | "serif"
  | "sans"
  | "custom";

export type PlatformProfileKey = "desktop" | "mobile";

export interface TypographyProfile {
  enabled: boolean;
  fontPreset: FontPreset;
  customFontFamily: string;
  fontSize: number;
  lineHeight: number;
  paragraphSpacing: number;
  uniformTextSize: boolean;
  maxCharsEnabled: boolean;
  maxChars: number;
  horizontalPadding: number;
}

export interface TypewriterProfile {
  enabled: boolean;
  offset: number;
}

export interface DesktopUiSettings {
  hideRibbon: boolean;
  hideTabs: boolean;
  hideStatusBar: boolean;
  hideFileHeader: boolean;
  hideTitle: boolean;
  hideSideDockLeft: boolean;
  hideSideDockRight: boolean;
  fullScreen: boolean;
  revealHeaderOnHover: boolean;
}

export interface MobileUiSettings {
  hideViewHeader: boolean;
  hideNavbar: boolean;
  hideMobileToolbar: boolean;
  hideTitle: boolean;
  showFloatingExitPill: boolean;
  autoFadeOnTyping: boolean;
}

export interface DesktopProfile {
  ui: DesktopUiSettings;
  typography: TypographyProfile;
  typewriter: TypewriterProfile;
}

export interface MobileProfile {
  ui: MobileUiSettings;
  typography: TypographyProfile;
  typewriter: TypewriterProfile;
}

export interface FocusHighlightSettings {
  scope: FocusScope;
  dimmedOpacity: number;
  smoothTransition: boolean;
  ignoredAbbreviations: string[];
}

export interface EditorClutterSettings {
  useSourceMode: boolean;
  hideProperties: boolean;
  hideGutters: boolean;
  hideBacklinks: boolean;
  hideScrollbars: boolean;
  hangingMarkdownSyntax: boolean;
  muteMarkdownSyntax: boolean;
  accentCaret: boolean;
  accentCaretColor: string;
}

export interface WordCounterSettings {
  enabled: boolean;
  showReadingTime: boolean;
  showSessionWords: boolean;
  wordsPerMinute: number;
  fadeWhileTyping: boolean;
}

export interface StyleCheckSettings {
  enabled: boolean;
  checkFillers: boolean;
  checkCliches: boolean;
  checkRedundancies: boolean;
  checkRepeatedWords: boolean;
}

export interface FocusedWritingSettings {
  schemaVersion: number;
  enabled: boolean;
  rememberStatePerDevice: boolean;
  desktop: DesktopProfile;
  mobile: MobileProfile;
  focus: FocusHighlightSettings;
  editor: EditorClutterSettings;
  wordCounter: WordCounterSettings;
  styleCheck: StyleCheckSettings;
}

export type ActiveDeviceProfile = DesktopProfile | MobileProfile;

export interface FocusController {
  readonly settings: FocusedWritingSettings;
  readonly isEnabled: boolean;
  readonly isMobile: boolean;
  getActiveProfile(): ActiveDeviceProfile;
  getActiveTypography(): TypographyProfile;
  getActiveTypewriter(): TypewriterProfile;
  notifyTypingActivity(): void;
  cycleFocusScope(): Promise<FocusScope>;
  setEnabled(enabled: boolean): Promise<void>;
}
