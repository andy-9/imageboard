#!/usr/bin/env bash
set -euo pipefail
set -x

rsync --recursive --verbose --delete \
    --exclude ".git" \
    --exclude ".github" \
    --exclude "node_modules" \
    --exclude "uploads" \
    --exclude "secrets.json" \
    --exclude ".env" \
    . andy@leo.uberspace.de:/home/andy/code/imageboard
ssh andy@leo.uberspace.de "cd ~/code/imageboard && mkdir -p uploads && npm ci --omit=dev && supervisorctl restart imageboard"
