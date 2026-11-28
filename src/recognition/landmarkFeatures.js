// Shared 3D hand landmark geometry extractor and local canvas renderer
// Consumes the 21 MediaPipe HandLandmarker keypoints:
// 0: Wrist
// 1..4: Thumb (CMC, MCP, IP, TIP)
// 5..8: Index (MCP, PIP, DIP, TIP)
// 9..12: Middle (MCP, PIP, DIP, TIP)
// 13..16: Ring (MCP, PIP, DIP, TIP)
// 17..20: Pinky (MCP, PIP, DIP, TIP)

export const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

export function distance3D(a, b) {
  if (!a || !b) return 0;
  const dx = (a.x || 0) - (b.x || 0);
  const dy = (a.y || 0) - (b.y || 0);
  const dz = (a.z || 0) - (b.z || 0);
  return Math.hypot(dx, dy, dz);
}

export function distance2D(a, b) {
  if (!a || !b) return 0;
  const dx = (a.x || 0) - (b.x || 0);
  const dy = (a.y || 0) - (b.y || 0);
  return Math.hypot(dx, dy);
}

function vectorBetween(from, to) {
  return {
    x: (to.x || 0) - (from.x || 0),
    y: (to.y || 0) - (from.y || 0),
    z: (to.z || 0) - (from.z || 0),
  };
}

function angleDegrees(a, b, c) {
  const v1 = vectorBetween(b, a);
  const v2 = vectorBetween(b, c);
  const mag1 = Math.hypot(v1.x, v1.y, v1.z);
  const mag2 = Math.hypot(v2.x, v2.y, v2.z);
  if (mag1 < 1e-6 || mag2 < 1e-6) return 180;
  const dot = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z;
  const cos = Math.max(-1, Math.min(1, dot / (mag1 * mag2)));
  return (Math.acos(cos) * 180) / Math.PI;
}

function fingerExtensionState(landmarks, mcpIdx, pipIdx, dipIdx, tipIdx, palmScale) {
  const wrist = landmarks[0];
  const mcp = landmarks[mcpIdx];
  const pip = landmarks[pipIdx];
  const dip = landmarks[dipIdx];
  const tip = landmarks[tipIdx];

  const pipAngle = angleDegrees(mcp, pip, dip);
  const dipAngle = angleDegrees(pip, dip, tip);
  const tipToWrist = distance3D(tip, wrist) / palmScale;
  const pipToWrist = distance3D(pip, wrist) / palmScale;
  const tipToMcp = distance3D(tip, mcp) / palmScale;

  const avgJointAngle = (pipAngle + dipAngle) / 2;
  const ratio = tipToWrist / Math.max(pipToWrist, 0.01);

  const isExtended = avgJointAngle >= 152 && ratio >= 1.12 && tipToMcp >= 0.55;
  const isCurled = avgJointAngle <= 122 || ratio <= 0.95 || tipToMcp <= 0.45;
  const isHalfBent = !isExtended && !isCurled;

  return {
    isExtended,
    isCurled,
    isHalfBent,
    avgJointAngle,
    tipToWrist,
    tipToMcp,
    ratio,
  };
}

function thumbExtensionState(landmarks, palmScale) {
  const wrist = landmarks[0];
  const cmc = landmarks[1];
  const mcp = landmarks[2];
  const ip = landmarks[3];
  const tip = landmarks[4];
  const indexMcp = landmarks[5];
  const middleMcp = landmarks[9];
  const pinkyMcp = landmarks[17];

  const ipAngle = angleDegrees(mcp, ip, tip);
  const mcpAngle = angleDegrees(cmc, mcp, ip);
  const tipToIndexMcp = distance3D(tip, indexMcp) / palmScale;
  const tipToMiddleMcp = distance3D(tip, middleMcp) / palmScale;
  const tipToPinkyMcp = distance3D(tip, pinkyMcp) / palmScale;
  const tipToWrist = distance3D(tip, wrist) / palmScale;

  const isExtendedOut =
    ipAngle >= 145 &&
    mcpAngle >= 140 &&
    tipToIndexMcp >= 0.45 &&
    tipToPinkyMcp >= 0.85;

  const isTuckedAcrossPalm =
    tipToPinkyMcp <= 0.72 || tipToMiddleMcp <= 0.48;

  const isAlongsideIndex =
    tipToIndexMcp <= 0.55 && ipAngle >= 135 && tipToWrist >= 0.9;

  // Vertical direction in screen coordinates (smaller y = higher up)
  const deltaY = (tip.y - mcp.y) / palmScale;
  const deltaX = (tip.x - mcp.x) / palmScale;
  const isPointingUp = deltaY <= -0.35 && Math.abs(deltaY) > Math.abs(deltaX) * 0.9;

  return {
    isExtendedOut,
    isTuckedAcrossPalm,
    isAlongsideIndex,
    isPointingUp,
    ipAngle,
    tipToIndexMcp,
    tipToMiddleMcp,
    tipToPinkyMcp,
    tipToWrist,
  };
}

export function extractSingleHandFeatures(landmarks, handednessLabel = 'Right') {
  if (!Array.isArray(landmarks) || landmarks.length < 21) {
    return null;
  }

  const wrist = landmarks[0];
  const middleMcp = landmarks[9];
  const palmScale = Math.max(distance3D(wrist, middleMcp), 0.04);

  const thumb = thumbExtensionState(landmarks, palmScale);
  const index = fingerExtensionState(landmarks, 5, 6, 7, 8, palmScale);
  const middle = fingerExtensionState(landmarks, 9, 10, 11, 12, palmScale);
  const ring = fingerExtensionState(landmarks, 13, 14, 15, 16, palmScale);
  const pinky = fingerExtensionState(landmarks, 17, 18, 19, 20, palmScale);

  const thumbIndexDist = distance3D(landmarks[4], landmarks[8]) / palmScale;
  const thumbMiddleDist = distance3D(landmarks[4], landmarks[12]) / palmScale;
  const thumbRingDist = distance3D(landmarks[4], landmarks[16]) / palmScale;
  const thumbPinkyDist = distance3D(landmarks[4], landmarks[20]) / palmScale;
  const indexMiddleDist = distance3D(landmarks[8], landmarks[12]) / palmScale;
  const middleRingDist = distance3D(landmarks[12], landmarks[16]) / palmScale;

  // Vertical orientation of palm (wrist below middle MCP in screen y)
  const uprightScore = (wrist.y - middleMcp.y) / palmScale;
  const isHandUpright = uprightScore >= 0.35;

  // Palm center proxy
  const palmCenter = {
    x: (wrist.x + landmarks[5].x + landmarks[9].x + landmarks[17].x) / 4,
    y: (wrist.y + landmarks[5].y + landmarks[9].y + landmarks[17].y) / 4,
    z: (wrist.z + landmarks[5].z + landmarks[9].z + landmarks[17].z) / 4,
  };

  return {
    handedness: handednessLabel,
    palmScale,
    palmCenter,
    uprightScore,
    isHandUpright,
    landmarks,
    fingers: { thumb, index, middle, ring, pinky },
    distances: {
      thumbIndexDist,
      thumbMiddleDist,
      thumbRingDist,
      thumbPinkyDist,
      indexMiddleDist,
      middleRingDist,
    },
  };
}

export function extractHandsFeatures(handLandmarksList = [], handednesses = []) {
  if (!Array.isArray(handLandmarksList) || handLandmarksList.length === 0) {
    return { hands: [], twoHandMetrics: null };
  }

  const hands = handLandmarksList
    .map((landmarks, idx) => {
      const label = handednesses?.[idx]?.[0]?.categoryName || (idx === 0 ? 'Right' : 'Left');
      return extractSingleHandFeatures(landmarks, label);
    })
    .filter(Boolean);

  let twoHandMetrics = null;
  if (hands.length >= 2) {
    const h1 = hands[0];
    const h2 = hands[1];
    const avgScale = Math.max((h1.palmScale + h2.palmScale) / 2, 0.04);

    const palmCenterDist = distance2D(h1.palmCenter, h2.palmCenter) / avgScale;
    const wristDist = distance2D(h1.landmarks[0], h2.landmarks[0]) / avgScale;
    const indexTipDist = distance2D(h1.landmarks[8], h2.landmarks[8]) / avgScale;
    const middleTipDist = distance2D(h1.landmarks[12], h2.landmarks[12]) / avgScale;
    const closestHandDist = Math.min(palmCenterDist, wristDist, indexTipDist);

    twoHandMetrics = {
      palmCenterDist,
      wristDist,
      indexTipDist,
      middleTipDist,
      closestHandDist,
    };
  }

  return { hands, twoHandMetrics };
}

export function drawHandLandmarks(canvas, video, handLandmarksList = []) {
  if (!canvas || !video) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const width = video.videoWidth || canvas.clientWidth || 640;
  const height = video.videoHeight || canvas.clientHeight || 480;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  ctx.clearRect(0, 0, width, height);

  if (!Array.isArray(handLandmarksList) || handLandmarksList.length === 0) {
    return;
  }

  for (const landmarks of handLandmarksList) {
    ctx.strokeStyle = '#2CA8AA';
    ctx.lineWidth = 2.5;
    for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
      const start = landmarks[startIdx];
      const end = landmarks[endIdx];
      if (!start || !end) continue;
      ctx.beginPath();
      ctx.moveTo(start.x * width, start.y * height);
      ctx.lineTo(end.x * width, end.y * height);
      ctx.stroke();
    }

    for (let i = 0; i < landmarks.length; i++) {
      const pt = landmarks[i];
      const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
      ctx.fillStyle = isTip ? '#F0B86E' : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(pt.x * width, pt.y * height, isTip ? 4.5 : 3, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
}
