import {
  ASL_RECOGNIZER_CONFIG,
  ASL_SUPPORTED_SIGNS,
  classifyAslLandmarks,
} from './aslRecognizer.js';
import {
  ISL_RECOGNIZER_CONFIG,
  ISL_SUPPORTED_SIGNS,
  classifyIslLandmarks,
} from './islRecognizer.js';

export const DEFAULT_SIGN_LANGUAGE = 'isl';

export const SIGN_RECOGNIZER_REGISTRY = {
  isl: {
    config: ISL_RECOGNIZER_CONFIG,
    supportedSigns: ISL_SUPPORTED_SIGNS,
    classify: classifyIslLandmarks,
  },
  asl: {
    config: ASL_RECOGNIZER_CONFIG,
    supportedSigns: ASL_SUPPORTED_SIGNS,
    classify: classifyAslLandmarks,
  },
};

export const SIGN_LANGUAGE_OPTIONS = [
  SIGN_RECOGNIZER_REGISTRY.isl.config,
  SIGN_RECOGNIZER_REGISTRY.asl.config,
];

export function getSignRecognizer(languageId) {
  return SIGN_RECOGNIZER_REGISTRY[languageId] || SIGN_RECOGNIZER_REGISTRY.isl;
}
