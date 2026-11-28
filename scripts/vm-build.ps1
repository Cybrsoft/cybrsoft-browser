<#
  Cybrsoft Browser — one-shot Windows VM build bootstrap.

  Run this in an **elevated** PowerShell on a fresh Windows VM to go from nothing
  to a Cybrsoft Browser installer. See docs/BUILD_CLOUD_VM.md for how to create
  the VM on free cloud credits.

  STATUS: first-iteration. A Windows Firefox build almost never passes on the
  very first attempt (toolchain/path quirks). Treat the FIRST run as the
  debug/measurement run — it installs everything, prints the real build time, and
  surfaces anything to fix. Paste the log to iterate. Needs ~40 GB free disk.
#>
#Requires -RunAsAdministrator
$ErrorActionPreference = "Stop"
$Root = "C:\cb"
function Step($m) { Write-Host "`n==== $m ====" -ForegroundColor Cyan }

Step "1/5 Chocolatey"
if (-not (Get-Command choco -ErrorAction SilentlyContinue)) {
  Set-ExecutionPolicy Bypass -Scope Process -Force
  [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.SecurityProtocolType]::Tls12
  Invoke-Expression ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))
}

Step "2/5 Git + Visual Studio C++ build tools (large; ~10-20 min)"
choco install -y git
# MSVC + Windows SDK (the 'Desktop development with C++' workload)
choco install -y visualstudio2022buildtools --package-parameters "--add Microsoft.VisualStudio.Workload.VCTools --includeRecommended --quiet"
# refresh PATH for this session so git is callable
$env:Path = [Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [Environment]::GetEnvironmentVariable("Path","User")

Step "3/5 Clone Cybrsoft Browser"
if (-not (Test-Path $Root)) { git clone https://github.com/Cybrsoft/cybrsoft-browser $Root }
else { git -C $Root pull --ff-only }

Step "4/5 Install MozillaBuild (provides the shell + python/make for mach)"
$mb = Join-Path $env:TEMP "MozillaBuildSetup.exe"
Invoke-WebRequest "https://ftp.mozilla.org/pub/mozilla/libraries/win32/MozillaBuildSetup-Latest.exe" -OutFile $mb
Start-Process -Wait -FilePath $mb -ArgumentList "/S"

Step "5/5 Build + package (tens of minutes to hours)"
$start = Get-Date
# Call MozillaBuild's bash directly. (start-shell.bat opens an interactive shell
# that ignores -c and exits without running anything.)
$bash = @("C:\mozilla-build\msys2\usr\bin\bash.exe", "C:\mozilla-build\msys\bin\bash.exe") |
        Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $bash) { throw "MozillaBuild bash not found - did step 4 install it?" }
$env:MOZILLABUILD = "C:\mozilla-build\"
$env:MSYS2_PATH_TYPE = "inherit"
$env:CHERE_INVOKING = "1"
git config --global core.autocrlf false
git config --global core.longpaths true
$script = 'set -euxo pipefail; export GIT_CONFIG_COUNT=2 GIT_CONFIG_KEY_0=core.autocrlf GIT_CONFIG_VALUE_0=false GIT_CONFIG_KEY_1=core.longpaths GIT_CONFIG_VALUE_1=true; for d in /c/mozilla-build/bin /c/mozilla-build/python3; do [ -d "$d" ] && export PATH="$d:$PATH"; done; cd /c/cb; build/scripts/fetch-source.sh; build/scripts/apply-patches.sh; build/scripts/build.sh; build/scripts/package.sh'
& $bash -l -c $script
if ($LASTEXITCODE -ne 0) { throw "build pipeline failed (exit $LASTEXITCODE) - see the output above" }
$mins = [int]((Get-Date) - $start).TotalMinutes

Step "Result"
Write-Host "Build time: $mins min"
$inst = Get-ChildItem -Recurse -Path (Join-Path $Root "engine") -Filter "*.exe" -ErrorAction SilentlyContinue |
        Where-Object { $_.FullName -match 'dist' }
if ($inst) { Write-Host "Installer(s):" -ForegroundColor Green; $inst | ForEach-Object { Write-Host "  $($_.FullName)" } }
else { Write-Host "No installer found — check the build log above for the failing step." -ForegroundColor Yellow }
