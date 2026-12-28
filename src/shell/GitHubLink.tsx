// The demo's GitHub entry: a link-style icon button in the top-right chrome.
//
// It is demo-only chrome (consumers pass their own `headerActions` in the
// public shells). `nsh/base` `Link` owns the link role, keyboard activation and
// the external `openUrl` path (the app's `nsh.json` `openUrl` capability grants
// `https`), so pressing it opens the repository in the platform's browser; the
// look matches the shell's glass circle controls.

import { token } from "nsh";
import { Link as BaseLink } from "nsh/base";
import { t } from "nsh/i18n";
import { Icon } from "../sg/Icon";
import { control, corners, pressed, selected } from "../sg/materials";
import { MOTION, motion } from "../sg/motion";

/** The canonical repository URL (same as README.md and SG_RELEASES_URL). */
export const GITHUB_URL = "https://github.com/jixoai/nsh-solid-glass";

export function GitHubLink(props: { compact?: boolean; style?: object }) {
  const size = () => (props.compact ? 26 : 31);
  const icon = () => (props.compact ? 14 : 16);
  return (
    <BaseLink
      testID="sg-github-link"
      href={GITHUB_URL}
      accessibilityLabel={t("shell.openGitHub")}
      hitSlop={props.compact ? { top: 8, bottom: 8, left: 8, right: 8 } : undefined}
      style={{
        ...control(),
        width: size(),
        height: size(),
        paddingHorizontal: 0,
        paddingVertical: 0,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        ...corners(999),
        ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity, transform"),
        ...(props.style ?? {}),
      }}
      hoverStyle={selected()}
      activeStyle={pressed}
      focusVisibleStyle={{ outlineWidth: 2, outlineColor: token("focus-line"), outlineOffset: 1 }}
    >
      <Icon name="github" size={icon()} tint={token("foreground")} />
    </BaseLink>
  );
}
