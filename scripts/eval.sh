#!/usr/bin/env bash
# Measures a plugin: runs its eval cases with the plugin and without it.
#
#   scripts/eval.sh koni-id                       every case, 3 runs each way
#   scripts/eval.sh koni-id --case review --runs 1
#
# The cases are in evals/<plugin>, not in the plugin, so that nobody installs them. This copies both
# to a temporary folder. It runs Claude on your own account: MAX_COST_USD is its limit, 20 by default.
# Results stay on this machine, in evals/results.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
plugin="${1:?Which plugin? For example: scripts/eval.sh koni-id}"
shift
[[ -d "$root/evals/$plugin" ]] || { echo "eval: there is no evals/$plugin." >&2; exit 1; }

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
cp -R "$root/plugins/$plugin" "$work/$plugin"
cp -R "$root/evals/$plugin" "$work/$plugin/evals"

results="$root/evals/results/$plugin-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$results"
# The models are fixed, so that two runs can be compared.
claude plugin eval "$work/$plugin" \
  --trust-plugin --scaffold --allow-tools Write Edit --no-publish \
  --model "${EVAL_MODEL:-claude-sonnet-5-6}" --judge-model "${JUDGE_MODEL:-claude-haiku-5-5}" \
  --max-cost-usd "${MAX_COST_USD:-20}" --concurrency 6 --output-dir "$results" "$@"
