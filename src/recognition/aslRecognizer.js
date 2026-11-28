// Separate American Sign Language (ASL) isolated sign recognition module.
// Configures MediaPipe HandLandmarker for 1 dominant hand (numHands: 1),
// matching ASL's single-handed manual fingerspelling and core static signs.
// Strictly isolated static sign/word recognition — NOT continuous ASL sentence translation.

export const ASL_RECOGNIZER_CONFIG = {
  id: 'asl',
  shortLabel: 'ASL',
  name: 'American Sign Language (ASL)',
  flag: '🇺🇸',
  scopeLabel: 'Isolated static sign / fingerspelling recognition (1 hand)',
  modelName: 'MediaPipe HandLandmarker (float16) + ASL Landmark Classifier',
  numHands: 1,
  confidenceThreshold: 0.76,
  stabilityFrames: 4,
  minHandDetectionConfidence: 0.55,
  minHandPresenceConfidence: 0.55,
  minTrackingConfidence: 0.55,
  limitationNote:
    'Recognizes isolated static single-hand ASL signs and letters listed below. Motion signs (such as J or Z) and continuous ASL grammar are not supported yet.',
};

export const ASL_SUPPORTED_SIGNS = [
  { word: 'A', handsRequired: 1, cue: 'Closed fist with thumb resting upright beside index knuckle' },
  { word: 'B', handsRequired: 1, cue: 'Four fingers straight upright together, thumb tucked across palm' },
  { word: 'C', handsRequired: 1, cue: 'All fingers gently curved in a C shape facing thumb' },
  { word: 'D', handsRequired: 1, cue: 'Index finger straight up; middle, ring & pinky touch thumb' },
  { word: 'F', handsRequired: 1, cue: 'Thumb and index tips pinched in O; middle, ring & pinky up' },
  { word: 'I', handsRequired: 1, cue: 'Pinky finger straight up, other fingers curled' },
  { word: 'L', handsRequired: 1, cue: 'Index finger up and thumb out at 90° L-shape' },
  { word: 'V', handsRequired: 1, cue: 'Index and middle fingers up and spread in a V' },
  { word: 'Water', handsRequired: 1, cue: 'ASL W-handshape: index, middle & ring fingers extended' },
  { word: 'Y', handsRequired: 1, cue: 'Thumb and pinky extended outward (Y / shaka shape)' },
  { word: 'I Love You', handsRequired: 1, cue: 'Thumb, index, and pinky extended; middle & ring curled' },
  { word: 'Hello', handsRequired: 1, cue: 'Open upright palm with all five fingers extended' },
];

function scoreExtended(finger) {
  return finger.isExtended ? 1 : finger.isHalfBent ? 0.3 : 0;
}

function scoreCurled(finger) {
  return finger.isCurled ? 1 : finger.isHalfBent ? 0.3 : 0;
}

function evaluateAslHand(hand) {
  const { thumb, index, middle, ring, pinky } = hand.fingers;
  const d = hand.distances;

  const candidates = [
    {
      word: 'A',
      // Fist with thumb alongside index (not tucked across palm, not wide out)
      score:
        (scoreCurled(index) +
          scoreCurled(middle) +
          scoreCurled(ring) +
          scoreCurled(pinky) +
          Number(thumb.isAlongsideIndex && !thumb.isTuckedAcrossPalm)) /
        5,
    },
    {
      word: 'B',
      // 4 fingers extended upright, thumb tucked across palm
      score:
        (Number(hand.isHandUpright) +
          Number(thumb.isTuckedAcrossPalm) +
          scoreExtended(index) +
          scoreExtended(middle) +
          scoreExtended(ring) +
          scoreExtended(pinky)) /
        6,
    },
    {
      word: 'C',
      // Semi-bent curved C-shape: no full straight extensions, thumb/index gap open
      score:
        (Number(index.isHalfBent || (!index.isExtended && !index.isCurled)) +
          Number(middle.isHalfBent || (!middle.isExtended && !middle.isCurled)) +
          Number(ring.isHalfBent || (!ring.isExtended && !ring.isCurled)) +
          Number(d.thumbIndexDist >= 0.55 && d.thumbIndexDist <= 1.35) +
          Number(d.thumbMiddleDist >= 0.55 && d.thumbMiddleDist <= 1.4)) /
        5,
    },
    {
      word: 'D',
      // Index straight up, middle/ring curled to thumb
      score:
        (scoreExtended(index) +
          scoreCurled(middle) +
          scoreCurled(ring) +
          scoreCurled(pinky) +
          Number(d.thumbMiddleDist < 0.72 || thumb.isTuckedAcrossPalm)) /
        5,
    },
    {
      word: 'F',
      // Thumb + index pinched (O-circle), middle/ring/pinky extended upright
      score:
        (Number(d.thumbIndexDist < 0.48) +
          Number(!index.isExtended) +
          scoreExtended(middle) +
          scoreExtended(ring) +
          scoreExtended(pinky)) /
        5,
    },
    {
      word: 'I',
      // Pinky up alone
      score:
        (scoreCurled(index) +
          scoreCurled(middle) +
          scoreCurled(ring) +
          scoreExtended(pinky) +
          Number(!thumb.isExtendedOut)) /
        5,
    },
    {
      word: 'L',
      // Index up + thumb out
      score:
        (Number(thumb.isExtendedOut) +
          scoreExtended(index) +
          scoreCurled(middle) +
          scoreCurled(ring) +
          scoreCurled(pinky)) /
        5,
    },
    {
      word: 'V',
      // Index + middle up and spread, ring + pinky curled
      score:
        (scoreExtended(index) +
          scoreExtended(middle) +
          scoreCurled(ring) +
          scoreCurled(pinky) +
          Number(d.indexMiddleDist >= 0.35)) /
        5,
    },
    {
      word: 'Water',
      // ASL W handshape: 3 fingers up, pinky curled to thumb
      score:
        (scoreExtended(index) +
          scoreExtended(middle) +
          scoreExtended(ring) +
          scoreCurled(pinky) +
          Number(d.thumbPinkyDist < 0.85 || thumb.isTuckedAcrossPalm)) /
        5,
    },
    {
      word: 'Y',
      // Thumb + pinky out, index/middle/ring curled
      score:
        (Number(thumb.isExtendedOut) +
          scoreCurled(index) +
          scoreCurled(middle) +
          scoreCurled(ring) +
          scoreExtended(pinky)) /
        5,
    },
    {
      word: 'I Love You',
      // Thumb + index + pinky extended, middle + ring curled
      score:
        (Number(thumb.isExtendedOut) +
          scoreExtended(index) +
          scoreCurled(middle) +
          scoreCurled(ring) +
          scoreExtended(pinky)) /
        5,
    },
    {
      word: 'Hello',
      // All 5 fingers open upright (thumb out, not tucked)
      score:
        (Number(hand.isHandUpright) +
          Number(thumb.isExtendedOut) +
          scoreExtended(index) +
          scoreExtended(middle) +
          scoreExtended(ring) +
          scoreExtended(pinky)) /
        6,
    },
  ];

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0];
}

export function classifyAslLandmarks(features) {
  if (!features || !Array.isArray(features.hands) || features.hands.length === 0) {
    return {
      language: 'asl',
      status: 'no-hand',
      recognized: false,
      word: null,
      label: 'No hand detected',
      confidence: 0,
    };
  }

  const threshold = ASL_RECOGNIZER_CONFIG.confidenceThreshold;
  const best = evaluateAslHand(features.hands[0]);

  if (best && best.score >= threshold) {
    return {
      language: 'asl',
      status: 'recognized',
      recognized: true,
      word: best.word,
      label: best.word,
      confidence: Number(best.score.toFixed(2)),
      handsCount: features.hands.length,
    };
  }

  return {
    language: 'asl',
    status: 'uncertain',
    recognized: false,
    word: null,
    label: 'Sign not recognized',
    confidence: Number((best?.score || 0).toFixed(2)),
    handsCount: features.hands.length,
  };
}
