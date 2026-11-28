import { useCallback, useEffect, useRef, useState } from 'react';
import { createHandLandmarkerInstance } from '../recognition/handLandmarkerEngine.js';
import {
  drawHandLandmarks,
  extractHandsFeatures,
} from '../recognition/landmarkFeatures.js';
import {
  DEFAULT_SIGN_LANGUAGE,
  getSignRecognizer,
} from '../recognition/index.js';

export function useSignRecognition(initialLanguage = DEFAULT_SIGN_LANGUAGE) {
  const [signLanguage, setSignLanguageState] = useState(initialLanguage);
  const [cameraStatus, setCameraStatus] = useState('idle'); // idle | requesting | active | permission-denied | unavailable | error
  const [cameraError, setCameraError] = useState('');

  const [modelStatus, setModelStatus] = useState('idle'); // idle | loading | ready | error
  const [modelError, setModelError] = useState('');

  const [isPaused, setIsPaused] = useState(false);
  const [handDetectionStatus, setHandDetectionStatus] = useState('inactive'); // inactive | paused | no-hand | hand-detected
  const [detectedHandsCount, setDetectedHandsCount] = useState(0);

  const [recognitionStatus, setRecognitionStatus] = useState('idle'); // idle | loading-model | paused | waiting-for-hand | stabilizing | recognized | not-recognized | error
  const [recognizedWord, setRecognizedWord] = useState('');
  const [confidence, setConfidence] = useState(0);

  const [sentenceText, setSentenceText] = useState('');
  const [addedWordsStack, setAddedWordsStack] = useState([]);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const landmarkerRef = useRef(null);
  const landmarkerLanguageRef = useRef(null);
  const rafRef = useRef(null);
  const lastProcessedAtRef = useRef(0);
  const lastVideoTimeRef = useRef(-1);
  const stabilityBufferRef = useRef({ word: null, count: 0 });
  const isMountedRef = useRef(true);

  const activeRecognizer = getSignRecognizer(signLanguage);

  const clearOverlayCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  const closeLandmarker = useCallback(() => {
    if (landmarkerRef.current) {
      try {
        landmarkerRef.current.close?.();
      } catch {
        // Ignore close errors
      }
      landmarkerRef.current = null;
      landmarkerLanguageRef.current = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    clearOverlayCanvas();
    stabilityBufferRef.current = { word: null, count: 0 };
    lastVideoTimeRef.current = -1;

    setCameraStatus((prev) =>
      prev === 'active' || prev === 'requesting' ? 'idle' : prev
    );
    setIsPaused(false);
    setHandDetectionStatus('inactive');
    setDetectedHandsCount(0);
    setRecognitionStatus('idle');
    setRecognizedWord('');
    setConfidence(0);
  }, [clearOverlayCanvas]);

  const loadModelForLanguage = useCallback(
    async (targetLang) => {
      const recognizer = getSignRecognizer(targetLang);
      closeLandmarker();
      setModelStatus('loading');
      setModelError('');
      setRecognitionStatus('loading-model');

      try {
        const instance = await createHandLandmarkerInstance({
          numHands: recognizer.config.numHands,
          minHandDetectionConfidence: recognizer.config.minHandDetectionConfidence,
          minHandPresenceConfidence: recognizer.config.minHandPresenceConfidence,
          minTrackingConfidence: recognizer.config.minTrackingConfidence,
        });

        if (!isMountedRef.current) {
          instance.close?.();
          return null;
        }

        landmarkerRef.current = instance;
        landmarkerLanguageRef.current = targetLang;
        setModelStatus('ready');
        return instance;
      } catch (err) {
        if (!isMountedRef.current) return null;
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to load hand landmark recognition model.';
        setModelStatus('error');
        setModelError(msg);
        setRecognitionStatus('error');
        return null;
      }
    },
    [closeLandmarker]
  );

  // Switch sign language explicitly: resets live prediction state and swaps model config
  const selectSignLanguage = useCallback(
    (nextLang) => {
      if (nextLang !== 'isl' && nextLang !== 'asl') return;
      if (nextLang === signLanguage) return;

      stabilityBufferRef.current = { word: null, count: 0 };
      setRecognizedWord('');
      setConfidence(0);
      setDetectedHandsCount(0);
      setModelError('');
      setSignLanguageState(nextLang);

      if (cameraStatus === 'active') {
        loadModelForLanguage(nextLang);
      } else {
        closeLandmarker();
        setModelStatus('idle');
        setRecognitionStatus('idle');
      }
    },
    [cameraStatus, closeLandmarker, loadModelForLanguage, signLanguage]
  );

  const startCamera = useCallback(async () => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setCameraStatus('unavailable');
      setCameraError(
        'Camera preview is not supported in this browser. You can still type a message manually below and speak it aloud.'
      );
      return;
    }

    stopCamera();
    setCameraError('');
    setCameraStatus('requesting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      if (!isMountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      setCameraStatus('active');
      setIsPaused(false);
      await loadModelForLanguage(signLanguage);
    } catch (err) {
      if (!isMountedRef.current) return;
      const errName = err?.name || '';
      if (
        errName === 'NotAllowedError' ||
        errName === 'PermissionDeniedError' ||
        errName === 'SecurityError'
      ) {
        setCameraStatus('permission-denied');
        setCameraError(
          'Camera permission was denied. Allow camera access in browser settings and tap Start Camera again.'
        );
      } else if (
        errName === 'NotFoundError' ||
        errName === 'DevicesNotFoundError'
      ) {
        setCameraStatus('unavailable');
        setCameraError(
          'No camera was detected on this device. Connect a camera or type your message below.'
        );
      } else {
        setCameraStatus('error');
        setCameraError(
          'Could not start camera preview. Make sure no other app is using the camera and try again.'
        );
      }
    }
  }, [loadModelForLanguage, signLanguage, stopCamera]);

  const togglePause = useCallback(() => {
    if (cameraStatus !== 'active') return;
    setIsPaused((prev) => {
      const next = !prev;
      if (next) {
        clearOverlayCanvas();
        stabilityBufferRef.current = { word: null, count: 0 };
        setHandDetectionStatus('paused');
        setRecognitionStatus('paused');
      } else {
        setHandDetectionStatus('no-hand');
        setRecognitionStatus(modelStatus === 'ready' ? 'waiting-for-hand' : 'loading-model');
      }
      return next;
    });
  }, [cameraStatus, clearOverlayCanvas, modelStatus]);

  // Attach MediaStream to <video> when active
  useEffect(() => {
    if (cameraStatus === 'active' && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play?.().catch(() => {});
    }
  }, [cameraStatus]);

  // Real frame-by-frame landmark detection & language-specific classification loop
  useEffect(() => {
    if (
      cameraStatus !== 'active' ||
      modelStatus !== 'ready' ||
      isPaused ||
      !landmarkerRef.current
    ) {
      return;
    }

    let cancelled = false;

    const processFrame = (timestamp) => {
      if (cancelled) return;

      const video = videoRef.current;
      const landmarker = landmarkerRef.current;

      if (
        video &&
        landmarker &&
        landmarkerLanguageRef.current === signLanguage &&
        video.readyState >= 2 &&
        video.videoWidth > 0 &&
        timestamp - lastProcessedAtRef.current >= 95
      ) {
        if (video.currentTime !== lastVideoTimeRef.current) {
          lastVideoTimeRef.current = video.currentTime;
          lastProcessedAtRef.current = timestamp;

          try {
            const results = landmarker.detectForVideo(video, timestamp);
            const landmarks = results?.landmarks || [];
            const handednesses = results?.handednesses || [];

            drawHandLandmarks(canvasRef.current, video, landmarks);

            if (landmarks.length === 0) {
              stabilityBufferRef.current = { word: null, count: 0 };
              setHandDetectionStatus('no-hand');
              setDetectedHandsCount(0);
              setRecognitionStatus('waiting-for-hand');
              setRecognizedWord('');
              setConfidence(0);
            } else {
              setHandDetectionStatus('hand-detected');
              setDetectedHandsCount(landmarks.length);

              const features = extractHandsFeatures(landmarks, handednesses);
              const prediction = activeRecognizer.classify(features);

              if (prediction.recognized && prediction.word) {
                const buf = stabilityBufferRef.current;
                if (buf.word === prediction.word) {
                  buf.count += 1;
                } else {
                  buf.word = prediction.word;
                  buf.count = 1;
                }

                const pct = Math.round((prediction.confidence || 0) * 100);
                if (buf.count >= activeRecognizer.config.stabilityFrames) {
                  setRecognitionStatus('recognized');
                  setRecognizedWord(prediction.word);
                  setConfidence(pct);
                } else {
                  setRecognitionStatus('stabilizing');
                  setConfidence(pct);
                }
              } else {
                stabilityBufferRef.current = { word: null, count: 0 };
                setRecognitionStatus('not-recognized');
                setRecognizedWord('');
                setConfidence(Math.round((prediction.confidence || 0) * 100));
              }
            }
          } catch {
            // Keep video alive even if a single frame fails landmarking
          }
        }
      }

      rafRef.current = requestAnimationFrame(processFrame);
    };

    rafRef.current = requestAnimationFrame(processFrame);

    return () => {
      cancelled = true;
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [activeRecognizer, cameraStatus, isPaused, modelStatus, signLanguage]);

  // Cleanup everything on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stopCamera();
      closeLandmarker();
    };
  }, [closeLandmarker, stopCamera]);

  const addRecognizedWord = useCallback(
    (wordToAdd = recognizedWord) => {
      const clean = typeof wordToAdd === 'string' ? wordToAdd.trim() : '';
      if (!clean) return false;

      setSentenceText((prev) => {
        const trimmed = prev.trim();
        return trimmed ? `${trimmed} ${clean}` : clean;
      });
      setAddedWordsStack((prev) => [...prev, clean]);
      return true;
    },
    [recognizedWord]
  );

  const undoLastWord = useCallback(() => {
    setSentenceText((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return '';

      const lastAdded = addedWordsStack[addedWordsStack.length - 1];
      if (lastAdded && trimmed.endsWith(lastAdded)) {
        return trimmed.slice(0, trimmed.length - lastAdded.length).trim();
      }

      const parts = trimmed.split(/\s+/);
      parts.pop();
      return parts.join(' ');
    });
    setAddedWordsStack((prev) => (prev.length > 0 ? prev.slice(0, -1) : prev));
  }, [addedWordsStack]);

  const clearSentence = useCallback(() => {
    setSentenceText('');
    setAddedWordsStack([]);
  }, []);

  return {
    signLanguage,
    selectSignLanguage,
    activeConfig: activeRecognizer.config,
    supportedSigns: activeRecognizer.supportedSigns,

    videoRef,
    canvasRef,
    cameraStatus,
    cameraError,
    isCameraActive: cameraStatus === 'active',
    startCamera,
    stopCamera,

    modelStatus,
    modelError,
    retryLoadModel: () => loadModelForLanguage(signLanguage),

    isPaused,
    togglePause,

    handDetectionStatus,
    detectedHandsCount,
    recognitionStatus,
    recognizedWord,
    confidence,

    sentenceText,
    setSentenceText,
    addedWordsCount: addedWordsStack.length,
    addRecognizedWord,
    undoLastWord,
    clearSentence,
  };
}
