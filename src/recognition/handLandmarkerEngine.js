// Shared MediaPipe HandLandmarker loader & video-frame landmark extractor.
// Runs strictly locally in the browser using bundled WASM (/mediapipe/wasm) and
// the official hand_landmarker.task model (/models/hand_landmarker.task),
// with explicit error handling if WebAssembly, WebGL, or model loading fails.

const LOCAL_WASM_PATH = '/mediapipe/wasm';
const CDN_WASM_PATH =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm';

const LOCAL_MODEL_PATH = '/models/hand_landmarker.task';
const CDN_MODEL_PATH =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

export async function createHandLandmarkerInstance({
  numHands = 2,
  minHandDetectionConfidence = 0.55,
  minHandPresenceConfidence = 0.55,
  minTrackingConfidence = 0.55,
} = {}) {
  const visionPkg = await import('@mediapipe/tasks-vision');
  const { FilesetResolver, HandLandmarker } = visionPkg;

  if (!FilesetResolver || !HandLandmarker) {
    throw new Error('MediaPipe HandLandmarker runtime is unavailable.');
  }

  let vision;
  try {
    vision = await FilesetResolver.forVisionTasks(LOCAL_WASM_PATH);
  } catch {
    vision = await FilesetResolver.forVisionTasks(CDN_WASM_PATH);
  }

  const buildOptions = (modelAssetPath, delegate) => ({
    baseOptions: {
      modelAssetPath,
      delegate,
    },
    runningMode: 'VIDEO',
    numHands,
    minHandDetectionConfidence,
    minHandPresenceConfidence,
    minTrackingConfidence,
  });

  // Try local model + GPU -> local model + CPU -> CDN model + CPU
  const attempts = [
    () => HandLandmarker.createFromOptions(vision, buildOptions(LOCAL_MODEL_PATH, 'GPU')),
    () => HandLandmarker.createFromOptions(vision, buildOptions(LOCAL_MODEL_PATH, 'CPU')),
    () => HandLandmarker.createFromOptions(vision, buildOptions(CDN_MODEL_PATH, 'CPU')),
  ];

  let lastError = null;
  for (const createAttempt of attempts) {
    try {
      return await createAttempt();
    } catch (err) {
      lastError = err;
    }
  }

  const msg = lastError instanceof Error ? lastError.message : 'Unknown initialization error';
  throw new Error(`Could not initialize MediaPipe HandLandmarker (${msg}).`);
}
