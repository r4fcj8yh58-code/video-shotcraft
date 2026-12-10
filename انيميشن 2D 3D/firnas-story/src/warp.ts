// Time warp from the voice onto the story's nominal seconds. Identity until the voice exists; then regenerate from its words.
import { useCurrentFrame } from "remotion";
import { TOTAL } from "./story";
export const WARP_FRAMES = TOTAL;
export const warpT = (t: number) => t;
export const useStoryFrame = () => Math.min(TOTAL - 1, warpT(useCurrentFrame() / 30) * 30);
