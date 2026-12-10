# Sa3ed Shorts 3D: one-time project setup (Windows PowerShell)
# Usage: powershell -ExecutionPolicy Bypass -File setup.ps1 -Project "$HOME\sa3ed-shorts"
param([string]$Project = "$HOME\sa3ed-shorts")
$ErrorActionPreference = "Stop"
$Engine = "https://github.com/mromidev/claude-animated-shorts.git"

function Need($cmd, $hint) {
  if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) { Write-Host "MISSING: $cmd  ->  $hint"; $script:missing = $true }
}
$missing = $false
Need node   "winget install OpenJS.NodeJS.LTS"
Need git    "winget install Git.Git"
Need ffmpeg "winget install Gyan.FFmpeg"
Need python "winget install Python.Python.3.12"
if ($missing) { Write-Host "Install the missing tools, open a NEW terminal, then run setup again."; exit 1 }
$nodeMajor = [int]((node -v).TrimStart('v').Split('.')[0])
if ($nodeMajor -lt 18) { Write-Host "Node $nodeMajor is too old -> winget upgrade OpenJS.NodeJS.LTS"; exit 1 }

New-Item -ItemType Directory -Force $Project | Out-Null
Set-Location $Project
if (-not (Test-Path "_engine\.git")) { git clone --depth 1 $Engine _engine } else { git -C _engine pull --ff-only }

if (-not (Test-Path "package.json")) {
  npm init -y | Out-Null
  npm pkg set type=module | Out-Null
  npm pkg set scripts.studio="remotion studio src/index.ts" | Out-Null
}
# versions tested together by Sa3ed (2026-11-19); newer ones may work but are untested
npm i --no-fund --no-audit --save-exact remotion@4.0.539 @remotion/cli@4.0.539 @remotion/three@4.0.539 @remotion/bundler@4.0.539 @remotion/renderer@4.0.539 three@0.186.1 @react-three/fiber@9.8.2 @react-three/postprocessing@3.2.2 postprocessing@6.39.5 react@19.3.1 react-dom@19.3.1
npm i -D --no-fund --no-audit typescript @types/react @types/three

New-Item -ItemType Directory -Force "src\videos", "scripts", "audio", "public", "out", "work" | Out-Null
if (-not (Test-Path "src\videos\bridge")) { Copy-Item -Recurse "_engine\templates\bridge" "src\videos\bridge" }
Copy-Item -Force "_engine\templates\scripts\*" "scripts\"
Copy-Item -Force "_engine\templates\audio\*" "audio\"
# Sa3ed patches: no blank frames with post-processing; use Remotion's bundled browser when Chrome is not installed
python "$PSScriptRoot\patch_postkick.py" "src\videos\bridge\Bridge.tsx"
$chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe"
if (-not (Test-Path $chrome)) {
  (Get-Content "scripts\bridge-stills.mjs" -Raw).Replace('const browserExecutable = "C:/Program Files/Google/Chrome/Application/chrome.exe";', 'const browserExecutable = null;') |
    Set-Content -Encoding utf8 "scripts\bridge-stills.mjs"
}

if (-not (Test-Path "src\Root.tsx")) {
@'
import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";

// Each new short: copy src/videos/bridge to src/videos/<slug> and add one <Composition> line here.
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
'@ | Set-Content -Encoding utf8 "src\Root.tsx"
@'
import { registerRoot } from "remotion";
import { RemotionRoot } from "./Root";
registerRoot(RemotionRoot);
'@ | Set-Content -Encoding utf8 "src\index.ts"
@'
{ "compilerOptions": { "target": "ES2022", "module": "ESNext", "moduleResolution": "Bundler", "jsx": "react-jsx",
  "strict": false, "skipLibCheck": true, "esModuleInterop": true, "lib": ["ES2022", "DOM"] }, "include": ["src"] }
'@ | Set-Content -Encoding utf8 "tsconfig.json"
}

python -m pip install --quiet numpy scipy pillow faster-whisper
if (-not $env:REMOTION_TMP) { Write-Host "TIP: set REMOTION_TMP to a folder on a drive with 20+ GB free (each bundle copies public/ there)." }
Write-Host "READY: $Project"
