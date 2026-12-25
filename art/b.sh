#!/bin/sh
# Runs one art script in Blender without a window: ./b.sh monster.py
cd "$(dirname "$0")" && exec ~/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P "$@"
