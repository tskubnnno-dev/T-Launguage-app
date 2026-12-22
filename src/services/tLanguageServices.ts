/**
 * Modular Service Architecture Registry for T LANGUAGE 2.0.
 *
 * All AI & translation services execute strictly server-side via `/api/*`
 * so API keys are never exposed in browser bundles.
 *
 * Persistence currently uses local device storage (`localStorage`) because no
 * Firebase configuration (`firebase-applet-config.json`) exists in this project
 * yet. Swap the storage adapters here when Firebase Auth & Firestore are connected.
 */

export const T_LANGUAGE_SERVICES = {
  authentication: { mode: 'local_guest', status: 'ready_for_firebase' },
  userLanguagePreferences: { mode: 'local_storage', status: 'active' },
  videoIntegration: { mode: 'official_embed_plus_upload', status: 'active' },
  speechRecognition: { mode: 'server_gemini_transcribe', endpoint: '/api/transcribe' },
  translationService: { mode: 'server_gemini_helium', endpoint: '/api/translate-video' },
  subtitleSynchronization: { mode: 'client_timeline_sync', status: 'active' },
  aiVoiceGeneration: { mode: 'server_gemini_tts', endpoint: '/api/tts' },
  signLanguageAvatar: { mode: 'threejs_demo_library', status: 'demo_unverified' },
  learningProgress: { mode: 'local_storage', status: 'active' },
  aiTutor: { mode: 'server_gemini_helium', endpoint: '/api/ai-tutor' },
  wordExplanation: { mode: 'server_gemini_helium', endpoint: '/api/explain-word' },
  savedVocabulary: { mode: 'local_storage', status: 'active' },
} as const;
