#!/usr/bin/env node
/**
 * Reports the latest longbridge/nsh GitHub release, so the demo's pinned
 * runtime (0.11.1, 9b9260c) can be re-tested when a newer release lands.
 *
 * Usage: node scripts/check-nsh-release.mjs [pinnedVersion] [pinnedHash]
 * Exit code 0 always (informational); prints a one-line verdict.
 * Needs network access to api.github.com.
 */
const pinned = process.argv[2] ?? "0.11.1";
const pinnedHash = process.argv[3] ?? "9b9260c";

async function main() {
  const res = await fetch("https://api.github.com/repos/longbridge/nsh/releases/latest", {
    headers: { accept: "application/vnd.github+json", "user-agent": "nsh-solid-glass-pin-check" },
  });
  if (!res.ok) {
    console.error(`nsh release check failed: HTTP ${res.status}`);
    return;
  }
  const release = await res.json();
  const tag = release.tag_name ?? "?";
  const at = release.published_at ?? "?";
  const notes = (release.body ?? "").replace(/\s+/g, " ").slice(0, 160);
  console.log(`latest release: ${tag} (${at})`);
  console.log(`pinned:         nsh ${pinned} (${pinnedHash})`);
  console.log(`action:         when the release moves past the pin, re-run \`nsh build\` + \`nsh check\` + \`nsh test\` against it before updating README/AGENTS and the runtime chips.`);
  if (notes) console.log(`release notes:  ${notes}`);
}

try {
  await main();
} catch (error) {
  console.error(`nsh release check failed: ${error instanceof Error ? error.message : String(error)}`);
}
