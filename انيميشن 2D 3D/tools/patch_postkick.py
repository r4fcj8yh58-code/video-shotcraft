"""Sa3ed Shorts 3D: fix blank frames with the post-processing chain (EffectComposer) in Remotion stills/renders.

Symptom: every still/frame is only the page background colour (#cfe3f2) while the scene renders fine without post.
Cause: Remotion advances the R3F canvas once on mount, before EffectComposer has built its passes.
Fix: a tiny <PostKick/> inside the canvas that advances twice more after mount (and on every frame), under delayRender.

Usage: python patch_postkick.py src/videos/<slug>/Bridge.tsx   (idempotent; run it on every copied template)
"""
import sys, re

p = sys.argv[1]
s = open(p, encoding="utf-8").read()
if "PostKick" in s:
    print("already patched:", p)
    sys.exit(0)

s = s.replace(
    'import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";',
    'import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";\n'
    '// Sa3ed patch: PostKick (see tools/patch_postkick.py)',
)
kick = '''
/** Sa3ed patch: re-advance the canvas after EffectComposer mounts, so stills/frames are never blank. */
const PostKick: React.FC = () => {
  const { advance } = useThree();
  const f = useCurrentFrame();
  useEffect(() => {
    const h = delayRender("post kick");
    requestAnimationFrame(() => { advance(performance.now()); requestAnimationFrame(() => { advance(performance.now()); continueRender(h); }); });
  }, [f, advance]);
  return null;
};
'''
anchor = "const Inner: React.FC"
if anchor not in s:
    sys.exit("anchor not found: is this the engine's Bridge.tsx?")
s = s.replace(anchor, kick + "\n" + anchor, 1)
s, n = re.subn(r"(<Inner id=\{id\} kit=\{kit\} />)", r"\1\n      <PostKick />", s, count=1)
if n != 1:
    sys.exit("could not insert <PostKick /> after <Inner .../>")
open(p, "w", encoding="utf-8").write(s)
print("patched:", p)
