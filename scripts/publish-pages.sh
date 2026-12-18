#!/usr/bin/env bash
set -euo pipefail

# Publish only the Vite output. An isolated index keeps the current checkout
# and any staged source changes untouched.
branch=refs/heads/gh-pages
source_commit=$(git rev-parse --short HEAD)
git_dir=$(git rev-parse --absolute-git-dir)
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT

touch dist/.nojekyll
tree=$(
  cd dist
  export GIT_DIR="$git_dir" GIT_INDEX_FILE="$temp/index" GIT_WORK_TREE="$PWD"
  git read-tree --empty
  git add --force --all -- .
  git write-tree
)

parent=()
if [[ -n $(git ls-remote --heads origin "$branch") ]]; then
  git fetch --no-tags origin "$branch"
  previous=$(git rev-parse FETCH_HEAD)
  if [[ "$tree" == "$(git rev-parse "$previous^{tree}")" ]]; then
    echo 'GitHub Pages already has this build.'
    exit 0
  fi
  parent=(-p "$previous")
fi

release=$(git commit-tree "$tree" "${parent[@]}" -m "Publish Orbita from $source_commit")
git push origin "$release:$branch"
