#!/usr/bin/env bash
# Puts the sample application in the workspace of the run.
set -euo pipefail
cp -R "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/app/." .
