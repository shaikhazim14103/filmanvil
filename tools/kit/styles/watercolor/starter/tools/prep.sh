#!/bin/sh
# One-time assets: the paper texture (paper.jpg) from paper.py. Kept once made; delete paper.jpg to remake it.
set -e
cd "$P"
if [ -s paper.jpg ]; then echo "paper.jpg kept"; else "$PY" paper.py && echo "paper.jpg made"; fi
