#!/usr/bin/env bash
# Sa3ed Shorts 3D: one-time project setup (macOS / Linux)
# Usage: bash setup.sh ~/sa3ed-shorts
set -e
P="${1:-$HOME/sa3ed-shorts}"
ENGINE=https://github.com/mromidev/claude-animated-shorts.git
miss=0
for c in node git ffmpeg python3; do command -v $c >/dev/null || { echo "MISSING: $c"; miss=1; }; done
[ $miss = 1 ] && { echo "Install the missing tools (macOS: brew install node git ffmpeg python), then run again."; exit 1; }
[ "$(node -v | tr -d v | cut -d. -f1)" -ge 18 ] || { echo "Node 18+ needed"; exit 1; }

mkdir -p "$P" && cd "$P"
[ -d _engine/.git ] && git -C _engine pull --ff-only || git clone --depth 1 "$ENGINE" _engine
[ -f package.json ] || { npm init -y >/dev/null; npm pkg set type=module scripts.studio="remotion studio src/index.ts" >/dev/null; }
# versions tested together by Sa3ed (2026-11-19); newer ones may work but are untested
npm i --no-fund --no-audit --save-exact remotion@4.0.539 @remotion/cli@4.0.539 @remotion/three@4.0.539 \
  @remotion/bundler@4.0.539 @remotion/renderer@4.0.539 three@0.186.1 @react-three/fiber@9.8.2 \
  @react-three/postprocessing@3.2.2 postprocessing@6.39.5 react@19.3.1 react-dom@19.3.1
npm i -D --no-fund --no-audit typescript @types/react @types/three
mkdir -p src/videos scripts audio public out work
[ -d src/videos/bridge ] || cp -r _engine/templates/bridge src/videos/bridge
cp -f _engine/templates/scripts/* scripts/; cp -f _engine/templates/audio/* audio/
HERE="$(cd "$(dirname "$0")" && pwd)"
python3 "$HERE/patch_postkick.py" src/videos/bridge/Bridge.tsx
# use the bundled Chromium (not a Windows Chrome path) on macOS/Linux
sed -i.bak 's#const browserExecutable = "C:/Program Files/Google/Chrome/Application/chrome.exe";#const browserExecutable = null;#' scripts/bridge-stills.mjs && rm -f scripts/bridge-stills.mjs.bak
if [ ! -f src/Root.tsx ]; then
cat > src/Root.tsx <<'EOF'
import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
// Each new short: copy src/videos/bridge to src/videos/<slug> and add one <Composition> line here.
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
EOF
printf 'import { registerRoot } from "remotion";\nimport { RemotionRoot } from "./Root";\nregisterRoot(RemotionRoot);\n' > src/index.ts
echo '{ "compilerOptions": { "target": "ES2022", "module": "ESNext", "moduleResolution": "Bundler", "jsx": "react-jsx", "strict": false, "skipLibCheck": true, "esModuleInterop": true, "lib": ["ES2022","DOM"] }, "include": ["src"] }' > tsconfig.json
fi
python3 -m pip install --quiet numpy scipy pillow faster-whisper || true
[ -n "$REMOTION_TMP" ] || echo "TIP: export REMOTION_TMP=<folder on a drive with 20+ GB free>"
echo "READY: $P"
