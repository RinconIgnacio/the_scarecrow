#!/bin/sh
exec python3 "$(dirname "$0")/probes.py" --show "$@"
