#!/bin/sh
# Copy the Gnome Garden layout, theme and mods into the Herdr app's home.
# HERDR_APP_HOME picks another home (default ~/.config/herdr-app). Run it again after a git pull.
set -eu
REPO=$(cd "$(dirname "$0")" && pwd)
DEST=${HERDR_APP_HOME:-"$HOME/.config/herdr-app"}
[ -d "$DEST" ] || { echo "Herdr home not found: $DEST (open the Herdr app once first)" >&2; exit 1; }
mkdir -p "$DEST/mods" "$DEST/layouts" "$DEST/themes"
for m in gnome-garden gnome-side gnome-tabs; do
  rm -rf "$DEST/mods/$m"
  cp -R "$REPO/mods/$m" "$DEST/mods/$m"
done
cp "$REPO/layouts/gnome-garden.json" "$DEST/layouts/"
cp "$REPO/themes/gnome-garden.json" "$DEST/themes/"
echo "Gnome Garden installed in $DEST"
