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
# Run the whole pipeline inside MozillaBuild's bash. If 'start-shell.bat -c' is
# unsupported on this MozillaBuild, use the bundled bash instead:
#   & "C:\mozilla-build\msys2\usr\bin\bash.exe" -l -c "cd /c/cb && build/scripts/fetch-source.sh && ..."
& "C:\mozilla-build\start-shell.bat" -c "cd /c/cb && build/scripts/fetch-source.sh && build/scripts/apply-patches.sh && build/scripts/build.sh && build/scripts/package.sh"
$mins = [int]((Get-Date) - $start).TotalMinutes

Step "Result"
Write-Host "Build time: $mins min"
$inst = Get-ChildItem -Recurse -Path (Join-Path $Root "engine") -Filter "*.exe" -ErrorAction SilentlyContinue |
        Where-Object { $_.FullName -match 'dist' }
if ($inst) { Write-Host "Installer(s):" -ForegroundColor Green; $inst | ForEach-Object { Write-Host "  $($_.FullName)" } }
else { Write-Host "No installer found — check the build log above for the failing step." -ForegroundColor Yellow }
