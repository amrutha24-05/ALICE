// Separate Indian Sign Language (ISL) isolated sign recognition module.
// Configures MediaPipe HandLandmarker for 2 hands (numHands: 2) because ISL
// frequently uses two-handed interactions alongside single-handed signs.
// Strictly isolated static sign/word recognition — NOT continuous ISL grammar translation.

export const ISL_RECOGNIZER_CONFIG = {
  id: 'isl',
  shortLabel: 'ISL',
  name: 'Indian Sign Language (ISL)',
  flag: '🇮🇳',
  scopeLabel: 'Isolated static sign / word recognition (1 & 2 hands)',
  modelName: 'MediaPipe HandLandmarker (float16) + ISL Landmark Classifier',
  numHands: 2,
  confidenceThreshold: 0.74,
  stabilityFrames: 4,
  minHandDetectionConfidence: 0.55,
  minHandPresenceConfidence: 0.55,
  minTrackingConfidence: 0.55,
  limitationNote:
    'Recognizes isolated static 1-hand and 2-hand ISL signs listed below. Motion-based ISL sentences and regional dialects are not supported yet.',
};

export const ISL_SUPPORTED_SIGNS = [
  {
    word: 'Hello (Namaste)',
    handsRequired: 2,
    cue: 'Press both open palms together upright (Namaste)',
  },
  {
    word: 'Help',
    handsRequired: 2,
    cue: 'One closed fist resting on/near the other open palm',
  },
  {
    word: 'Book',
    handsRequired: 2,
    cue: 'Both open flat hands side-by-side palms open',
  },
  {
    word: 'Water',
    handsRequired: 1,
    cue: 'Index, middle & ring fingers up; thumb & pinky curled',
  },
  {
    word: 'Food',
    handsRequired: 1,
    cue: 'Fingertips gathered toward thumb tip (eat/tapered hand)',
  },
  {
    word: 'Good',
    handsRequired: 1,
    cue: 'Thumb pointing up with all four fingers curled',
  },
  {
    word: 'Yes',
    handsRequired: 1,
    cue: 'Closed fist held steady',
  },
  {
    word: 'Stop',
    handsRequired: 1,
    cue: 'Open hand with all five fingers extended upright',
  },
  {
    word: 'Call',
    handsRequired: 1,
    cue: 'Thumb and pinky extended out (phone shape)',
  },
  {
    word: 'I',
    handsRequired: 1,
    cue: 'Index finger extended alone, other fingers curled',
  },
];

function scoreExtended(finger) {
  return finger.isExtended ? 1 : finger.isHalfBent ? 0.35 : 0;
}

function scoreCurled(finger) {
  return finger.isCurled ? 1 : finger.isHalfBent ? 0.3 : 0;
}

function evaluateSingleHandIsl(hand) {
  const { thumb, index, middle, ring, pinky } = hand.fingers;
  const d = hand.distances;

  const candidates = [
    {
      word: 'Water',
      // W-handshape / 3 middle fingers extended, pinky curled near thumb
      score:
        (scoreExtended(index) +
          scoreExtended(middle) +
          scoreExtended(ring) +
          scoreCurled(pinky) +
          (d.thumbPinkyDist < 0.85 ? 1 : thumb.isTuckedAcrossPalm ? 0.85 : 0.2)) /
        5,
    },
    {
      word: 'Food',
      // Tapered O-cluster: fingertips gathered close to thumb tip
      score:
        (Number(d.thumbIndexDist < 0.55) +
          Number(d.thumbMiddleDist < 0.65) +
          Number(d.thumbRingDist < 0.85) +
          Number(!index.isExtended && !middle.isExtended && !ring.isExtended) +
          Number(thumb.tipToIndexMcp > 0.28)) /
        5,
    },
    {
      word: 'Good',
      // Thumbs-up upright, 4 fingers curled
      score:
        (Number(thumb.isPointingUp && thumb.isExtendedOut) +
          scoreCurled(index) +
          scoreCurled(middle) +
          scoreCurled(ring) +
          scoreCurled(pinky)) /
        5,
    },
    {
      word: 'Yes',
      // Closed fist with thumb folded (not pointing up)
      score:
        (Number(!thumb.isPointingUp && !thumb.isExtendedOut) +
          scoreCurled(index) +
          scoreCurled(middle) +
          scoreCurled(ring) +
          scoreCurled(pinky)) /
        5,
    },
    {
      word: 'Stop',
      // All 5 fingers clearly open and upright
      score:
        (Number(hand.isHandUpright) +
          Number(thumb.isExtendedOut || thumb.tipToIndexMcp > 0.45) +
          scoreExtended(index) +
          scoreExtended(middle) +
          scoreExtended(ring) +
          scoreExtended(pinky)) /
        6,
    },
    {
      word: 'Call',
      // Thumb + pinky extended (phone/shaka), middle 3 curled
      score:
        (Number(thumb.isExtendedOut) +
          scoreCurled(index) +
          scoreCurled(middle) +
          scoreCurled(ring) +
          scoreExtended(pinky)) /
        5,
    },
    {
      word: 'I',
      // Index finger pointing alone, middle/ring/pinky curled
      score:
        (scoreExtended(index) +
          scoreCurled(middle) +
          scoreCurled(ring) +
          scoreCurled(pinky) +
          Number(!thumb.isExtendedOut || thumb.tipToMiddleMcp < 0.7)) /
        5,
    },
  ];

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0];
}

export function classifyIslLandmarks(features) {
  if (!features || !Array.isArray(features.hands) || features.hands.length === 0) {
    return {
      language: 'isl',
      status: 'no-hand',
      recognized: false,
      word: null,
      label: 'No hand detected',
      confidence: 0,
    };
  }

  const { hands, twoHandMetrics } = features;
  const threshold = ISL_RECOGNIZER_CONFIG.confidenceThreshold;

  // Evaluate two-handed ISL signs first when both hands are visible
  if (hands.length >= 2 && twoHandMetrics) {
    const h1 = hands[0];
    const h2 = hands[1];

    const h1OpenCount = [
      h1.fingers.index.isExtended,
      h1.fingers.middle.isExtended,
      h1.fingers.ring.isExtended,
      h1.fingers.pinky.isExtended,
    ].filter(Boolean).length;

    const h2OpenCount = [
      h2.fingers.index.isExtended,
      h2.fingers.middle.isExtended,
      h2.fingers.ring.isExtended,
      h2.fingers.pinky.isExtended,
    ].filter(Boolean).length;

    const h1CurledCount = [
      h1.fingers.index.isCurled,
      h1.fingers.middle.isCurled,
      h1.fingers.ring.isCurled,
      h1.fingers.pinky.isCurled,
    ].filter(Boolean).length;

    const h2CurledCount = [
      h2.fingers.index.isCurled,
      h2.fingers.middle.isCurled,
      h2.fingers.ring.isCurled,
      h2.fingers.pinky.isCurled,
    ].filter(Boolean).length;

    // 1. Hello (Namaste): Both hands open, upright, pressed closely together
    const namasteScore =
      (Number(h1OpenCount >= 3 && h2OpenCount >= 3) +
        Number(h1.isHandUpright && h2.isHandUpright) +
        Number(twoHandMetrics.palmCenterDist < 1.35) +
        Number(twoHandMetrics.indexTipDist < 1.25)) /
      4;

    // 2. Help: One open flat palm + one closed fist brought close together
    const oneOpenOneFist =
      (h1OpenCount >= 3 && h2CurledCount >= 3) ||
      (h2OpenCount >= 3 && h1CurledCount >= 3);
    const helpScore =
      (Number(oneOpenOneFist) +
        Number(twoHandMetrics.closestHandDist < 1.5) +
        Number(twoHandMetrics.palmCenterDist < 2.2)) /
      3;

    // 3. Book: Both open hands held side-by-side at moderate separation (not pressed in Namaste)
    const bookScore =
      (Number(h1OpenCount >= 4 && h2OpenCount >= 4) +
        Number(twoHandMetrics.palmCenterDist >= 1.35 && twoHandMetrics.palmCenterDist <= 2.9) +
        Number(twoHandMetrics.wristDist < 2.6)) /
      3;

    const twoHandBest = [
      { word: 'Hello (Namaste)', score: namasteScore },
      { word: 'Help', score: helpScore },
      { word: 'Book', score: bookScore },
    ].sort((a, b) => b.score - a.score)[0];

    if (twoHandBest.score >= threshold) {
      return {
        language: 'isl',
        status: 'recognized',
        recognized: true,
        word: twoHandBest.word,
        label: twoHandBest.word,
        confidence: Number(twoHandBest.score.toFixed(2)),
        handsCount: hands.length,
      };
    }
  }

  // Fallback to single-hand ISL sign classification on primary hand
  const singleBest = evaluateSingleHandIsl(hands[0]);
  if (singleBest && singleBest.score >= threshold) {
    return {
      language: 'isl',
      status: 'recognized',
      recognized: true,
      word: singleBest.word,
      label: singleBest.word,
      confidence: Number(singleBest.score.toFixed(2)),
      handsCount: hands.length,
    };
  }

  return {
    language: 'isl',
    status: 'uncertain',
    recognized: false,
    word: null,
    label: 'Sign not recognized',
    confidence: Number((singleBest?.score || 0).toFixed(2)),
    handsCount: hands.length,
  };
}
