# Building on a cloud VM (free credits)

The no-review path to a real Windows build: rent a Windows VM for a couple of
hours, build, download the installer, delete the VM. New cloud accounts come with
free credits that easily cover this.

> **First run = debug/measurement run.** A Windows Firefox build rarely passes on
> the first attempt (toolchain/path quirks). The VM gives you a full interactive
> Windows desktop to debug, and `scripts/vm-build.ps1` prints the real build time.
> Expect to iterate once or twice — paste logs and we fix it.

## Cost reality
A suitable VM (8 vCPU / 32 GB / 128 GB SSD) runs roughly **$0.40–0.60/hr** for
Windows. A build is ~1–2 hours, so **~$1 per build**. Free credits:
- **Azure:** ~$200 for 30 days (Windows-native, simplest).
- **Google Cloud:** ~$300 for 90 days (longer runway).
Either covers *dozens* of builds. **Delete or deallocate the VM when done** so it
stops billing credits.

## 1. Create the VM

### Azure (recommended — native Windows)
1. Sign up at <https://azure.microsoft.com/free> (needs a card for identity; free
   credit is not charged).
2. Portal → **Create a resource → Virtual machine**.
3. Image: **Windows Server 2022** (or Windows 11). Size: **Standard_D8s_v5**
   (8 vCPU / 32 GB) or **F8s_v2**. Region: nearest you.
4. OS disk: **128 GB**, **Premium SSD**. (The default 127 GB is fine.)
5. Allow **RDP (3389)**. Create admin username/password. Review + create.

### Google Cloud (more credit / longer window)
1. Sign up at <https://cloud.google.com/free>.
2. Compute Engine → **Create instance**. Machine: **n2-standard-8** (8 vCPU/32 GB).
3. Boot disk: change to **Windows Server 2022**, **150 GB SSD**.
4. Create. Set the Windows password (instance → "Set Windows password").

## 2. Connect
RDP into the VM (Windows: Remote Desktop Connection; macOS: Microsoft Remote
Desktop) with the public IP + your admin credentials.

## 3. Build
In the VM, open **PowerShell as Administrator** and run:

```powershell
# fetch just the build script and run it
Invoke-WebRequest https://raw.githubusercontent.com/Cybrsoft/cybrsoft-browser/main/scripts/vm-build.ps1 -OutFile vm-build.ps1
Set-ExecutionPolicy Bypass -Scope Process -Force
./vm-build.ps1
```

It installs Chocolatey, Git, the MSVC C++ build tools, MozillaBuild, clones the
repo, and runs `fetch-source → apply-patches → build → package`. First run pulls
several GB and takes a while. It prints the installer path at the end.

## 4. Get the installer
The installer lands under `C:\cb\engine\obj-*\dist\install\...`. Options:
- Copy it over the RDP session (drag-drop / shared clipboard), **or**
- Upload to cloud storage and download: e.g. Azure `azcopy`, or GCP
  `gsutil cp <installer> gs://<your-bucket>/`.

## 5. Tear down (important)
Stop the credit burn:
- **Azure:** VM → **Stop (deallocate)**, or delete the resource group.
- **GCP:** instance → **Stop** or **Delete**.
Deallocated/stopped VMs don't bill compute (a stopped disk costs pennies).

## Notes
- `scripts/vm-build.ps1` is first-iteration and **not yet run on Windows**; the
  first VM run validates it. If `start-shell.bat -c` fails, the script comments
  show the bundled-bash fallback.
- Keep the VM only while building; you can delete it entirely and re-create from
  these steps next time (the repo holds everything).
