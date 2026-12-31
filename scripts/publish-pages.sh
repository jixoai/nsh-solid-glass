#!/usr/bin/env bash
# Build the web demo and publish it to the gh-pages branch.
#
# The branch root is the static site itself: index.html, the content-hashed
# runtime files, browser/, assets/, CNAME and .nojekyll. GitHub Pages serves
# that branch at the custom domain.
#
# Usage: scripts/publish-pages.sh [--dry-run] [--no-push]
set -euo pipefail

# Keep macOS tar from writing AppleDouble metadata into the staged site.
export COPYFILE_DISABLE=1

usage() {
  cat <<'EOF'
Usage: scripts/publish-pages.sh [--dry-run] [--no-push]

Build `nsh package --target web` and update the gh-pages branch in a temporary
git worktree. The caller's checked-out branch is never modified.

  --dry-run    Build the site, stage it on gh-pages in a temporary worktree,
               verify the result, then remove the worktree. No commit, no push.
               Safe to re-run.
  --no-push    Build and commit on the local gh-pages branch, but do not push.
  -h, --help   Show this help.

Environment:
  NSH_BIN       nsh executable. Default: `nsh` in PATH, then ~/.local/bin/nsh,
                then ~/.nsh/bin/nsh.
  PAGES_BRANCH  Branch to publish. Default: gh-pages.
  PAGES_CNAME   Custom domain written to CNAME.
                Default: nsh-solid-glass.jixoai.com.
EOF
}

die() {
  echo "error: $*" >&2
  exit 1
}

dry_run=0
push=1
while [ "$#" -gt 0 ]; do
  case "$1" in
    --dry-run) dry_run=1 ;;
    --no-push) push=0 ;;
    -h|--help) usage; exit 0 ;;
    *) usage >&2; die "unknown argument: $1" ;;
  esac
  shift
done
[ "$dry_run" -eq 1 ] && push=0

root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

git rev-parse --is-inside-work-tree >/dev/null 2>&1 || die "not inside a git worktree: $root"
[ -f nsh.json ] || die "nsh.json not found in $root"

if [ -n "${NSH_BIN:-}" ]; then
  nsh="$NSH_BIN"
elif command -v nsh >/dev/null 2>&1; then
  nsh="$(command -v nsh)"
elif [ -x "$HOME/.local/bin/nsh" ]; then
  nsh="$HOME/.local/bin/nsh"
elif [ -x "$HOME/.nsh/bin/nsh" ]; then
  nsh="$HOME/.nsh/bin/nsh"
else
  die "nsh not found; set NSH_BIN"
fi
[ -x "$nsh" ] || die "nsh is not executable: $nsh"

branch="${PAGES_BRANCH:-gh-pages}"
cname="${PAGES_CNAME:-nsh-solid-glass.jixoai.com}"
case "$cname" in
  ""|*[!A-Za-z0-9.-]*) die "invalid CNAME: $cname" ;;
esac
local_ref="refs/heads/$branch"
remote_ref="refs/remotes/origin/$branch"

remote_url="$(git remote get-url origin 2>/dev/null || true)"
if [ "$push" -eq 1 ] && [ -z "$remote_url" ]; then
  die "no origin remote; use --no-push or add one"
fi

if [ -n "$(git status --porcelain 2>/dev/null)" ]; then
  echo "warning: the working tree has local changes; the package includes them" >&2
fi

build_dir="$(mktemp -d "${TMPDIR:-/tmp}/nsh-solid-glass-pages-build.XXXXXX")"
wt_root="$(mktemp -d "${TMPDIR:-/tmp}/nsh-solid-glass-pages-wt.XXXXXX")"
wt="$wt_root/worktree"

cleanup() {
  code=$?
  trap - EXIT
  if [ -e "$wt/.git" ]; then
    git worktree remove --force "$wt" >/dev/null 2>&1 || true
  fi
  if [ -d "$wt" ]; then
    rm -rf "$wt"
  fi
  git worktree prune >/dev/null 2>&1 || true
  rm -rf "$wt_root" "$build_dir"
  exit "$code"
}
trap cleanup EXIT

echo "==> Building the web package with $nsh"
"$nsh" package --target web -o "$build_dir"

# The package writes the app bundle into a directory named after nsh.json's
# name; fall back to the shallowest index.html for any other layout.
name="$(sed -n 's/^[[:space:]]*"name"[[:space:]]*:[[:space:]]*"\([^"]*\)".*$/\1/p' nsh.json | head -n 1)"
site=""
if [ -n "$name" ] && [ -f "$build_dir/$name/index.html" ]; then
  site="$build_dir/$name"
elif [ -f "$build_dir/index.html" ]; then
  site="$build_dir"
else
  best_depth=999
  while IFS= read -r index; do
    depth="$(awk -F/ '{ print NF }' <<<"$index")"
    if [ "$depth" -lt "$best_depth" ]; then
      best_depth="$depth"
      site="${index%/*}"
    fi
  done < <(find "$build_dir" -maxdepth 3 -type f -name index.html)
fi
[ -n "$site" ] && [ -s "$site/index.html" ] || die "could not find the packaged site under $build_dir"
echo "==> Packaged site: $site"

# Refresh origin's publish branch when we are going to push. Fetch failures
# (offline, or no branch yet) are not fatal: the local branch is the fallback.
if [ "$push" -eq 1 ] && [ -n "$remote_url" ]; then
  GIT_TERMINAL_PROMPT=0 git fetch --quiet origin "+refs/heads/$branch:$remote_ref" >/dev/null 2>&1 || true
fi

local_exists=0
remote_exists=0
if git show-ref --verify --quiet "$local_ref"; then local_exists=1; fi
if git show-ref --verify --quiet "$remote_ref"; then remote_exists=1; fi

if [ "$local_exists" -eq 1 ] && git worktree list --porcelain | grep -Fxq "branch $local_ref"; then
  die "$branch is checked out in another worktree; switch that worktree away first"
fi

# On a real publish, make the local publish branch follow origin when that is a
# fast-forward. Keep an unpushed local commit (it is regenerated content anyway)
# and rebase a diverged publish on origin rather than pushing a non-fast-forward.
if [ "$dry_run" -eq 0 ]; then
  if [ "$remote_exists" -eq 1 ] && [ "$local_exists" -eq 0 ]; then
    git branch "$branch" "$remote_ref"
    local_exists=1
  elif [ "$remote_exists" -eq 1 ] && [ "$local_exists" -eq 1 ]; then
    local_sha="$(git rev-parse "$local_ref")"
    remote_sha="$(git rev-parse "$remote_ref")"
    if [ "$local_sha" != "$remote_sha" ]; then
      if git merge-base --is-ancestor "$local_ref" "$remote_ref"; then
        git branch -f "$branch" "$remote_ref"
      elif git merge-base --is-ancestor "$remote_ref" "$local_ref"; then
        echo "==> Local $branch is ahead of origin/$branch; publishing on top of it" >&2
      else
        echo "==> Local $branch diverged from origin/$branch; basing this publish on origin" >&2
        git branch -f "$branch" "$remote_ref"
      fi
    fi
  fi
fi

if [ "$local_exists" -eq 1 ]; then
  echo "==> Checking out $branch in a temporary worktree"
  git worktree add --quiet "$wt" "$branch"
elif [ "$remote_exists" -eq 1 ]; then
  # Dry run with a remote branch but no local one: stage without creating it.
  echo "==> Checking out origin/$branch in a temporary worktree"
  git worktree add --quiet --detach "$wt" "$remote_ref"
else
  echo "==> Creating an orphan $branch in a temporary worktree"
  git worktree add --quiet --detach "$wt" HEAD
  ( cd "$wt" && git checkout --quiet --orphan "$branch" )
fi

# Replace the branch root wholesale; .git is the worktree's gitfile.
( cd "$wt" && git rm -rf --quiet . >/dev/null 2>&1 || true )
find "$wt" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
( cd "$site" && tar -cf - . ) | ( cd "$wt" && tar -xf - )

# Stage the agent-facing docs at the site root next to the packaged site, the
# way nsh.dev serves llms.txt: /llms.txt, /llms-full.txt, /skills/** (the
# consumer skill) and /docs/** (screenshots and the icon standard). The boot
# script below only reads index.html and the runtime modules, so the extra
# root files are left untouched.
echo "==> Staging agent docs (llms.txt, llms-full.txt, skills/, docs/)"
[ -s "$root/llms.txt" ] || die "llms.txt is missing in $root (run node scripts/gen-llms.mjs)"
[ -s "$root/llms-full.txt" ] || die "llms-full.txt is missing in $root (run node scripts/gen-llms.mjs)"
[ -s "$root/skills/nsh-solid-glass/SKILL.md" ] || die "skills/nsh-solid-glass/SKILL.md is missing in $root"
[ -d "$root/docs" ] || die "docs/ is missing in $root"
cp "$root/llms.txt" "$root/llms-full.txt" "$wt/"
cp -R "$root/skills" "$wt/skills"
cp -R "$root/docs" "$wt/docs"
find "$wt" -type f -name .DS_Store -delete

# Solid Glass boot screen + packaged-site layout guard: verifies the packaged
# runtime references a non-empty browser.<digest>/runtime.js that exists in the
# site (nsh's browser host JS comes from ~/.nsh/runtime/web/browser), writes
# sg-boot.css from theme/solid-glass.json and links it after nsh-page.*.css.
echo "==> Applying the Solid Glass boot screen (scripts/web-boot.mjs)"
command -v node >/dev/null 2>&1 || die "node not found; scripts/web-boot.mjs needs node"
node "$root/scripts/web-boot.mjs" "$wt" || die "web-boot failed; the staged site is incomplete or its boot screen could not be written"

printf '%s\n' "$cname" > "$wt/CNAME"
: > "$wt/.nojekyll"

[ -s "$wt/index.html" ] || die "staged site has no index.html"
[ -s "$wt/CNAME" ] || die "CNAME was not written"
[ -f "$wt/.nojekyll" ] || die ".nojekyll was not written"
[ -s "$wt/llms.txt" ] || die "llms.txt was not staged"
[ -s "$wt/llms-full.txt" ] || die "llms-full.txt was not staged"
[ -s "$wt/skills/nsh-solid-glass/SKILL.md" ] || die "the consumer skill was not staged"

file_count="$(find "$wt" -type f ! -name .git | wc -l | tr -d ' ')"
site_size="$(du -sh "$wt" | awk '{print $1}')"
echo "==> Staged $file_count file(s), $site_size, plus CNAME ($cname) and .nojekyll"

git -C "$wt" add -A -f
staged="$(git -C "$wt" status --porcelain)"

if [ -z "$staged" ]; then
  echo "==> $branch already has this exact content; nothing to commit"
else
  staged_count="$(printf '%s\n' "$staged" | wc -l | tr -d ' ')"
  if [ "$dry_run" -eq 1 ]; then
    echo "==> Dry run: $staged_count staged path(s); no commit, no push"
    printf '%s\n' "$staged" | sed -n '1,12p'
  else
    author_name="$(git config --get user.name || true)"
    author_email="$(git config --get user.email || true)"
    [ -n "$author_name" ] || author_name="nsh-solid-glass"
    [ -n "$author_email" ] || author_email="nsh-solid-glass@users.noreply.github.com"
    git -C "$wt" -c user.name="$author_name" -c user.email="$author_email" \
      commit --quiet -m "Publish web demo from $(git rev-parse --short HEAD)" \
      -m "Source: $(git rev-parse HEAD)"
    echo "==> Committed $branch: $(git -C "$wt" rev-parse --short HEAD)"
  fi
fi

if [ "$push" -eq 1 ]; then
  echo "==> Pushing $branch to origin"
  GIT_TERMINAL_PROMPT=0 git -C "$wt" push origin "HEAD:refs/heads/$branch"
  echo "==> Published http://$cname/"
else
  echo "==> Not pushing (--dry-run/--no-push)"
fi

echo "==> Done"
