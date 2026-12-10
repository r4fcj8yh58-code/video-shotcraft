// Time warp from the new voice (Saud, take 2) to the story timeline built on the first voice: word-start knots thinned to >= 0.6 s apart,
// monotone cubic (Fritsch-Carlson) so motion speeds change smoothly. Generated from work/clock/v2/words.json + work/clock/words.json.
import { useCurrentFrame } from "remotion";
const X = [0.000,1.040,1.920,2.800,4.107,4.880,5.920,6.640,7.280,8.320,8.960,9.680,10.850,11.640,12.560,13.577,14.560,15.800,16.480,17.240,17.840,19.320,20.680,21.600,22.606,23.520,25.632,26.560,27.680,28.640,29.280,30.293,31.320,32.240,33.200,34.480,35.240,35.920,36.800,37.480,38.400,39.360,40.560,42.057,43.200,44.160];
const Y = [0.000,0.960,1.700,2.533,3.680,4.520,5.200,6.320,7.000,7.867,8.520,9.280,10.360,11.640,12.700,14.073,15.253,16.867,17.573,18.400,19.000,20.340,22.053,23.360,24.400,25.253,26.992,27.813,28.680,29.820,30.453,31.800,32.453,33.600,34.880,36.400,37.493,38.240,39.340,40.000,41.160,42.706,43.766,45.446,46.619,47.766];
export const WARP_FRAMES = 1326;
const n = X.length, d: number[] = [], m: number[] = [];
for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
m.push(d[0]);
for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (3 * (X[i + 1] - X[i - 1])) / ((2 * X[i + 1] - X[i] - X[i - 1]) / d[i - 1] + (X[i + 1] + X[i] - 2 * X[i - 1]) / d[i]));
m.push(d[n - 2]);
/** new-voice seconds -> story seconds */
export const warpT = (t: number) => {
  if (t <= X[0]) return Y[0] + (t - X[0]);
  if (t >= X[n - 1]) return Y[n - 1] + (t - X[n - 1]);
  let i = 0; while (X[i + 1] < t) i++;
  const h = X[i + 1] - X[i], s = (t - X[i]) / h, s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * Y[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * Y[i + 1] + (s3 - s2) * h * m[i + 1];
};
/** the story frame (fractional) for the current output frame */
export const useStoryFrame = () => Math.min(1433, warpT(useCurrentFrame() / 30) * 30);
