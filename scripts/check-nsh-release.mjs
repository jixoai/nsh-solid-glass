#!/usr/bin/env node
/**
 * Reports the latest longbridge/nsh GitHub release, so the demo's pinned
 * main revision can be re-tested when a release catches up with it.
 *
 * Usage: node scripts/check-nsh-release.mjs [pinnedRevision]
 * Exit code 0 always (informational); prints a one-line verdict.
 */
const pinned = process.argv[2] ?? "4e95ae5";

async function main() {
  const res = await fetch("https://api.github.com/repos/longbridge/nsh/releases/latest", {
    headers: { accept: "application/vnd.github+json", "user-agent": "nsh-solid-glass-pin-check" },
  });
  if (!res.ok) {
    console.error(`nsh release check failed: HTTP ${res.status}`);
    process.exit(0);
  }
  const release = await res.json();
  const tag = release.tag_name ?? "?";
  const at = release.published_at ?? "?";
  const notes = (release.body ?? "").replace(/\s+/g, " ").slice(0, 160);
  console.log(`latest release: ${tag} (${at})`);
  console.log(`pinned main:    ${pinned}`);
  console.log(`action:         re-run \`nsh build\` + \`nsh check\` against the release runtime to see whether it exposes the full 75-export set before moving the pin.`);
  if (notes) console.log(`release notes:  ${notes}`);
}

await main();
