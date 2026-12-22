#!/bin/sh
# Assemble essai.js. esbuild vient des dépendances du dépôt.
cd "$(dirname "$0")" && npx -y esbuild@0.24.2 essai.ts --bundle --format=iife --outfile=essai.js
