# Copy the Gnome Garden layout, theme and mods into the Herdr app's home.
# $env:HERDR_APP_HOME picks another home (default ~/.config/herdr-app). Run it again after a git pull.
$ErrorActionPreference = "Stop"
$dest = if ($env:HERDR_APP_HOME) { $env:HERDR_APP_HOME } else { Join-Path $HOME ".config/herdr-app" }
if (-not (Test-Path $dest)) { throw "Herdr home not found: $dest (open the Herdr app once first)" }
foreach ($d in "mods", "layouts", "themes") { New-Item -ItemType Directory -Force (Join-Path $dest $d) | Out-Null }
foreach ($m in "gnome-garden", "gnome-side", "gnome-tabs") {
  $target = Join-Path $dest "mods/$m"
  if (Test-Path $target) { Remove-Item -Recurse -Force $target }
  Copy-Item -Recurse (Join-Path $PSScriptRoot "mods/$m") $target
}
Copy-Item (Join-Path $PSScriptRoot "layouts/gnome-garden.json") (Join-Path $dest "layouts")
Copy-Item (Join-Path $PSScriptRoot "themes/gnome-garden.json") (Join-Path $dest "themes")
"Gnome Garden installed in $dest"
