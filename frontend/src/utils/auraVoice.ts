import { auraService } from '../services/aura.service';

const ROMAN_TELUGU_STRONG = new Set([
  'talanoppi',
  'talnoppi',
  'gunde',
  'noppi',
  'jwaram',
  'daggu',
  'jalubu',
  'mandulu',
  'vesukovali',
  'veskovali',
  'vesukovala',
  'chupinchandi',
  'cheppandi',
  'cheyandi',
  'pettandi',
  'kavali',
  'naaku',
  'naku',
  'eeroju',
  'bhojanam',
  'tarvata',
  'kaalu',
  'kadupu',
  'veepu',
  'mokalu',
  'mokali',
  'garu',
]);

/**
 * Automatically detects whether text is Telugu (script or Romanized Telugu) or English.
 */
export function detectMessageLanguage(text?: string): 'en' | 'te' {
  if (!text) return 'en';
  if (/[\u0c00-\u0c7f]/.test(text)) {
    return 'te';
  }
  const tokens = text.toLowerCase().match(/[a-z]+/g) || [];
  if (tokens.some((t) => ROMAN_TELUGU_STRONG.has(t))) {
    return 'te';
  }
  return 'en';
}

const HARMLESS_EMERGENCY_NAV_REGEX =
  /\b(open|show|view|add|edit|list|update|delete|remove|manage|check|who\s+is|what\s+are)\s+(my\s+|the\s+)?emergency\s+contacts?\b|\bemergency\s+contacts?\s+(page|screen|list|tab|section)\b/i;

const EMERGENCY_TEXT_REGEX =
  /(\bsos\b|\bheart\s*(pain|ache|attack|hurts|hurting)\b|\bheartache\b|\bpain\s+in\s+(my\s+|the\s+)?(heart|chest)\b|\bchest\s*(pain|tightness|pressure|discomfort|hurts|burning)\b|\bcardiac\b|\bcannot\s+breathe\b|\bcan't\s+breathe\b|\bdifficulty\s+breathing\b|\bshortness\s+of\s+breath\b|\bfainted\b|\bfainting\b|\bunconscious\b|\bpassed\s+out\b|\bfell\s+down\b|\bsevere\s+bleeding\b|\bcall\s+(an?\s+)?ambulance\b|\bmedical\s+emergency\b|\bthis\s+is\s+(an?\s+)?emergency\b|\bhelp\s+me\b|\bstroke\b|గుండె.{0,15}(నొప్పి|పోటు|మంట|దడ|బరువు)|హార్ట్\s*(పెయిన్|అటాక్|నొప్పి)|ఛాతీ.{0,15}(నొప్పి|బరువు|మంట)|శ్వాస|ఊపిరి|అత్యవసర|ఎమర్జెన్సీ|అంబులెన్స్|కాపాడండి|పడిపోయా|స్పృహ|gunde.{0,12}noppi|chathi.{0,12}noppi|oopiri.{0,12}ledu|दिल.{0,10}दर्द|सीने.{0,10}दर्द|हार्ट\s*अटैक|बचाओ|आपातकाल|इमरजेंसी|இதய\s*வலி|நெஞ்சு\s*வலி|அவசரம்|காப்பாற்றுங்கள்|ಎದೆ\s*ನೋವು|ಹೃದಯ\s*ನೋವು|നെഞ്ച്\s*വേദന|ഹൃദയ\s*വേദന)/i;

/**
 * Returns true if text/transcript represents an acute medical emergency in English, Telugu, or other languages.
 */
export function isEmergencyPhrase(text?: string): boolean {
  if (!text) return false;
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (HARMLESS_EMERGENCY_NAV_REGEX.test(trimmed)) return false;
  if (/\bemergency\b/i.test(trimmed) && !/\bcontact/i.test(trimmed)) return true;
  return EMERGENCY_TEXT_REGEX.test(trimmed);
}

const END_CONVERSATION_MEDICAL_GUARD_REGEX =
  /\b(medicine|medicines|medication|medications|pill|pills|tablet|tablets|dose|doses|reminder|reminders|pain|ache|fever|sugar|bp|pressure|doctor|appointment|dolo|metformin|mandulu|noppi)\b/i;

const END_CONVERSATION_REGEX =
  /(\b(end|stop|close)\s+(the\s+|our\s+)?conversation\b|\bend\s+(the\s+|our\s+)?chat\b|\bstop\s+talking\b|\bthat'?s\s+all(\s+for\s+now)?\b|\bthat\s+is\s+all(\s+for\s+now)?\b|\bgood\s*bye\s*aura\b|\bbye\s*aura\b|\bsee\s+you\s+later\s*aura\b|సంభాషణ\s*ముగించు|ఇక\s*చాలు\s*ఆరా|ఆపు\s*ఆరా|ఇప్పటికి\s*చాలు|మాట్లాడటం\s*ఆపేయి|చాలు\s*ఆరా|ఇక\s*చాలు|ఇప్పటికి\s*చాలు\s*ఆరా|\binka\s*chalu\b|\bika\s*chalu\b|\bapu\s*aura\b|\bsambhashana\s*muginchu\b|\bmatladatam\s*apeyi\b)/i;

/**
 * Returns true if text indicates an explicit command to end/close the active conversational session.
 * Strictly excludes medical or reminder requests containing the word 'stop' (e.g. "Stop my medicine reminder").
 */
export function isExplicitEndConversationPhrase(text?: string): boolean {
  if (!text) return false;
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (END_CONVERSATION_MEDICAL_GUARD_REGEX.test(trimmed)) {
    return false;
  }
  return END_CONVERSATION_REGEX.test(trimmed);
}

export function isVoiceInputSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const hasMediaRecorder =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined';
  const hasSpeechRec = 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
  return hasMediaRecorder || hasSpeechRec;
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function isWakeWordSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
}

export type MicPermissionState = 'granted' | 'prompt' | 'denied' | 'unsupported';

export async function getMicrophonePermissionStatus(): Promise<MicPermissionState> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return 'unsupported';
  }
  try {
    if (navigator.permissions && typeof navigator.permissions.query === 'function') {
      const result = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      if (result.state === 'granted' || result.state === 'denied' || result.state === 'prompt') {
        return result.state;
      }
    }
  } catch {
    // Some browsers disallow querying microphone permission via Permissions API
  }
  return 'prompt';
}

export interface SpeakCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (err: any) => void;
}

let activeAudioEl: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;
let activeSpeakSessionId = 0;

export function stripSpeechMarkdown(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/http[s]?:\/\/\S+/g, '')
    .replace(/\*\*|__|\*|_|#|`/g, '')
    .replace(/•/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stopAllSpeech(): void {
  activeSpeakSessionId += 1;
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {}
    activeAudioEl = null;
  }
  if (activeAudioUrl) {
    try {
      URL.revokeObjectURL(activeAudioUrl);
    } catch {}
    activeAudioUrl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
}

/**
 * Speaks a message aloud automatically choosing a Telugu (te-IN) or English (en-US) voice.
 */
export function speakBilingualText(text: string, callbacks?: SpeakCallbacks): boolean {
  if (!isSpeechSynthesisSupported()) return false;

  const cleanText = stripSpeechMarkdown(text);
  if (!cleanText) return false;

  try {
    window.speechSynthesis.cancel();
    const lang = detectMessageLanguage(cleanText);
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = lang === 'te' ? 'te-IN' : 'en-US';
    utterance.rate = 0.93;

    const voices = window.speechSynthesis.getVoices();
    if (lang === 'te') {
      const teVoice = voices.find((v) => v.lang.toLowerCase().startsWith('te'));
      if (teVoice) {
        utterance.voice = teVoice;
      }
    } else {
      const enVoice =
        voices.find(
          (v) =>
            v.lang.toLowerCase().startsWith('en') &&
            (v.name.includes('Natural') ||
              v.name.includes('Google') ||
              v.name.includes('Samantha') ||
              v.name.includes('Zira'))
        ) || voices.find((v) => v.lang.toLowerCase().startsWith('en'));
      if (enVoice) {
        utterance.voice = enVoice;
      }
    }

    utterance.onstart = () => callbacks?.onStart?.();
    utterance.onend = () => callbacks?.onEnd?.();
    utterance.onerror = (e) => callbacks?.onError?.(e);

    window.speechSynthesis.speak(utterance);
    return true;
  } catch (err) {
    callbacks?.onError?.(err);
    return false;
  }
}

/**
 * Plays response using backend Sarvam Bulbul v3 (Neha voice) or Piper TTS,
 * transparently falling back to browser SpeechSynthesis for local dev environments
 * without backend TTS or keys.
 */
export async function speakWithBackendVoiceOrFallback(
  text: string,
  callbacks?: SpeakCallbacks
): Promise<boolean> {
  const cleanText = stripSpeechMarkdown(text);
  if (!cleanText) return false;

  stopAllSpeech();
  const sessionId = ++activeSpeakSessionId;
  const lang = detectMessageLanguage(cleanText);
  const targetLang = lang === 'te' ? 'te-IN' : 'en-IN';

  try {
    const { blob, engine } = await auraService.synthesizeSpeechWithEngine(cleanText, targetLang);
    if (sessionId !== activeSpeakSessionId) {
      return false;
    }
    const isBackendAudio =
      (engine === 'sarvam_neha' || engine === 'piper' || engine.includes('sarvam')) &&
      blob &&
      blob.size > 256;

    if (isBackendAudio) {
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      activeAudioEl = audio;
      activeAudioUrl = url;

      audio.onplay = () => callbacks?.onStart?.();
      audio.onended = () => {
        if (activeAudioUrl === url) {
          URL.revokeObjectURL(url);
          activeAudioUrl = null;
        }
        if (activeAudioEl === audio) activeAudioEl = null;
        callbacks?.onEnd?.();
      };
      audio.onerror = () => {
        if (activeAudioUrl === url) {
          URL.revokeObjectURL(url);
          activeAudioUrl = null;
        }
        if (activeAudioEl === audio) activeAudioEl = null;
        speakBilingualText(cleanText, callbacks);
      };

      callbacks?.onStart?.();
      await audio.play();
      return true;
    }
  } catch {
    if (sessionId !== activeSpeakSessionId) return false;
    // Fall back cleanly to browser SpeechSynthesis below
  }

  return speakBilingualText(cleanText, callbacks);
}

export const speakWithPiperOrFallback = speakWithBackendVoiceOrFallback;

export function playReminderChime(): void {
  if (typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx: AudioContext = new AudioCtx();
    const notes = [523.25, 659.25, 783.99]; // C5 -> E5 -> G5 calm healthcare chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + idx * 0.18;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.16, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.46);
    });
    window.setTimeout(() => {
      try {
        ctx.close();
      } catch {}
    }, 1400);
  } catch {
    // Ignore Web Audio restriction errors
  }
}

export function showBrowserMedicationNotification(
  medicineName: string,
  dosage: string,
  scheduledTime: string
): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    new Notification(`Time to Take Your Medicine: ${medicineName}`, {
      body: `Scheduled for ${scheduledTime} (${dosage}). Open Senior Sathi to confirm.`,
      tag: `med-reminder-${medicineName}-${scheduledTime}`,
    });
  } catch {
    // Ignore environments restricting Notification constructor
  }
}

export interface VoiceRecorderOptions {
  silenceTimeoutMs?: number;
  noSpeechTimeoutMs?: number;
  maxDurationMs?: number;
  continuous?: boolean;
}

export interface VoiceRecorderHandlers {
  onListeningChange: (listening: boolean) => void;
  onTranscribingChange: (transcribing: boolean) => void;
  onInterimTranscript?: (text: string) => void;
  onTranscript: (text: string, detectedLanguage?: 'en' | 'te') => void;
  onNoSpeech?: () => void;
  onError: (title: string, message: string, type?: 'error' | 'warning') => void;
}

export class BilingualVoiceController {
  private mediaRecorder: MediaRecorder | null = null;
  private mediaStream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private vadTimer: number | null = null;
  private recognition: any = null;
  private chunks: BlobPart[] = [];
  private aborted = false;
  private hadSpeech = false;
  private vadActive = false;

  private cleanupVad() {
    if (this.vadTimer !== null) {
      window.clearInterval(this.vadTimer);
      this.vadTimer = null;
    }
    if (this.audioContext) {
      try {
        this.audioContext.close();
      } catch {}
      this.audioContext = null;
    }
  }

  private cleanupStream() {
    this.cleanupVad();
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {}
      });
      this.mediaStream = null;
    }
  }

  /**
   * Monitors mic RMS volume and automatically stops recording once the user speaks
   * and then pauses for the configured silence timeout (default ~1.8 seconds).
   */
  private startSilenceMonitor(stream: MediaStream, options?: VoiceRecorderOptions) {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;

    const silenceTimeoutMs = Math.max(800, Math.min(5000, options?.silenceTimeoutMs ?? 1800));
    const noSpeechTimeoutMs = Math.max(4000, options?.noSpeechTimeoutMs ?? 10000);
    const maxDurationMs = Math.max(10000, options?.maxDurationMs ?? 45000);

    try {
      const ctx: AudioContext = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);

      const buffer = new Float32Array(analyser.fftSize);
      const startedAt = Date.now();
      let firstSpeechAt = 0;
      let lastSpeechAt = startedAt;
      let speechFrames = 0;
      let noiseSum = 0;
      let noiseCount = 0;
      let noiseFloor = 0.008;

      this.vadActive = true;
      this.hadSpeech = false;
      this.audioContext = ctx;
      this.vadTimer = window.setInterval(() => {
        if (!this.mediaRecorder || this.mediaRecorder.state !== 'recording') {
          this.cleanupVad();
          return;
        }

        if (typeof analyser.getFloatTimeDomainData === 'function') {
          analyser.getFloatTimeDomainData(buffer);
        } else {
          const byteBuf = new Uint8Array(analyser.fftSize);
          analyser.getByteTimeDomainData(byteBuf);
          for (let i = 0; i < byteBuf.length; i++) {
            buffer[i] = (byteBuf[i] - 128) / 128;
          }
        }

        let sqSum = 0;
        for (let i = 0; i < buffer.length; i++) {
          sqSum += buffer[i] * buffer[i];
        }
        const rms = Math.sqrt(sqSum / buffer.length);
        const now = Date.now();

        if (now - startedAt <= 450 && rms < 0.04) {
          noiseSum += rms;
          noiseCount += 1;
          noiseFloor = Math.min(0.03, Math.max(0.004, noiseSum / noiseCount));
        }

        const speechThreshold = Math.max(0.016, noiseFloor * 2.2);
        if (rms >= speechThreshold) {
          speechFrames += 1;
          if (speechFrames >= 2) {
            if (!this.hadSpeech) firstSpeechAt = now;
            this.hadSpeech = true;
            lastSpeechAt = now;
          }
        } else if (this.hadSpeech && now - firstSpeechAt >= 450 && now - lastSpeechAt >= silenceTimeoutMs) {
          this.stop();
        } else if (!this.hadSpeech && now - startedAt >= noSpeechTimeoutMs) {
          this.stop();
        } else if (now - startedAt >= maxDurationMs) {
          this.stop();
        }
      }, 100);
    } catch {
      this.vadActive = false;
      // Manual stop/Done button remains available if Web Audio monitoring fails
    }
  }

  async start(handlers: VoiceRecorderHandlers, options?: VoiceRecorderOptions): Promise<void> {
    this.abort();
    this.aborted = false;
    this.hadSpeech = false;
    this.vadActive = false;

    const canUseMediaRecorder =
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined';

    if (canUseMediaRecorder) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        this.mediaStream = stream;
        this.chunks = [];

        const candidates = [
          'audio/webm;codecs=opus',
          'audio/webm',
          'audio/ogg;codecs=opus',
          'audio/mp4',
        ];
        const mimeType = candidates.find((m) => {
          try {
            return MediaRecorder.isTypeSupported(m);
          } catch {
            return false;
          }
        });

        const recorder = mimeType
          ? new MediaRecorder(stream, { mimeType })
          : new MediaRecorder(stream);

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            this.chunks.push(ev.data);
          }
        };

        recorder.onstop = async () => {
          const capturedType = recorder.mimeType || mimeType || 'audio/webm';
          const collected = [...this.chunks];
          this.chunks = [];
          this.mediaRecorder = null;
          this.cleanupStream();
          handlers.onListeningChange(false);

          if (this.aborted || collected.length === 0) {
            return;
          }

          if (this.vadActive && !this.hadSpeech) {
            if (options?.continuous) {
              handlers.onNoSpeech?.();
              return;
            }
            handlers.onError(
              'No Speech Detected',
              'I did not hear anyone speaking. Tap the microphone and speak clearly when ready.',
              'warning'
            );
            return;
          }

          const blob = new Blob(collected, { type: capturedType });
          if (blob.size < 256) {
            handlers.onError(
              'No Speech Captured',
              'No audio was captured. Please hold or speak clearly before tapping Done.',
              'warning'
            );
            return;
          }

          handlers.onTranscribingChange(true);
          try {
            const res = await auraService.transcribeVoice(blob, 'auto');
            const text = (res?.text || '').trim();
            const detected = res?.language === 'te' ? 'te' : detectMessageLanguage(text);
            if (text) {
              handlers.onTranscript(text, detected);
            } else {
              handlers.onError(
                'Speech Not Recognized',
                'Could not hear clear speech in Telugu or English. Please try speaking again.',
                'warning'
              );
            }
          } catch (err: any) {
            const status = err?.response?.status;
            const detail = err?.response?.data?.detail;
            handlers.onError(
              status === 503 ? 'Voice Transcription Unavailable' : 'Voice Transcription Failed',
              detail || 'Could not transcribe voice automatically. Please type or try again.',
              status === 503 ? 'warning' : 'error'
            );
          } finally {
            handlers.onTranscribingChange(false);
          }
        };

        recorder.onerror = () => {
          this.cleanupStream();
          this.mediaRecorder = null;
          handlers.onListeningChange(false);
          handlers.onError('Microphone Error', 'Microphone recording stopped unexpectedly.', 'error');
        };

        this.mediaRecorder = recorder;
        recorder.start(250);
        this.startSilenceMonitor(stream, options);
        handlers.onListeningChange(true);
        return;
      } catch (err: any) {
        this.cleanupStream();
        if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
          handlers.onError(
            'Microphone Permission Denied',
            'Please allow microphone access in your browser to speak in Telugu or English.',
            'error'
          );
          return;
        }
        // Fall through to Web Speech API fallback if getUserMedia/MediaRecorder failed to start
      }
    }

    this.startSpeechRecognitionFallback(handlers);
  }

  private startSpeechRecognitionFallback(handlers: VoiceRecorderHandlers) {
    if (typeof window === 'undefined') return;
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      handlers.onError(
        'Voice Input Unavailable',
        'Voice input is not supported in this browser. Please type your query in English or Telugu.',
        'warning'
      );
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-IN';
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      let latestTranscript = '';
      recognition.onstart = () => handlers.onListeningChange(true);
      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; ++i) {
          transcript += event.results[i][0].transcript;
        }
        if (transcript.trim()) {
          latestTranscript = transcript.trim();
          handlers.onInterimTranscript?.(latestTranscript);
        }
      };
      recognition.onerror = (event: any) => {
        handlers.onListeningChange(false);
        if (event.error === 'not-allowed') {
          handlers.onError(
            'Microphone Permission Denied',
            'Please allow microphone access in your browser to use voice input.',
            'error'
          );
        } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
          handlers.onError(
            'Voice Input Notice',
            `Recognition issue: ${event.error}. You can still type in English or Telugu.`,
            'warning'
          );
        }
      };
      recognition.onend = () => {
        this.recognition = null;
        handlers.onListeningChange(false);
        if (latestTranscript && !this.aborted) {
          handlers.onTranscript(latestTranscript, detectMessageLanguage(latestTranscript));
        }
      };

      this.recognition = recognition;
      recognition.start();
    } catch {
      handlers.onListeningChange(false);
      handlers.onError('Microphone Error', 'Could not start voice input.', 'error');
    }
  }

  stop() {
    this.aborted = false;
    this.cleanupVad();
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      try {
        this.mediaRecorder.stop();
      } catch {}
      return;
    }
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {}
    }
  }

  abort() {
    this.aborted = true;
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      try {
        this.mediaRecorder.stop();
      } catch {}
    }
    this.mediaRecorder = null;
    this.cleanupStream();
    if (this.recognition) {
      try {
        this.recognition.abort();
      } catch {}
      this.recognition = null;
    }
  }
}

export interface WakeMatchResult {
  matched: boolean;
  phrase: string;
  trailingCommand: string;
}

const DEFAULT_WAKE_ALIASES = [
  'hey aura',
  'hi aura',
  'hello aura',
  'aura',
  // Common browser SpeechRecognition phonetic approximations for "Hey/Hi/Hello Aura"
  'hey ora',
  'hey laura',
  'hey aurora',
  'hey aora',
  'hey ara',
  'he aura',
  'hay aura',
  'a aura',
  'hi ora',
  'hi laura',
  'hi aurora',
  'hi ara',
  'hello ora',
  'hello laura',
  'hello aurora',
  'hello ara',
  'హే ఆరా',
  'ఆరా',
];

const SINGLE_WORD_WAKE_ALIASES = new Set(['aura', 'ఆరా']);

export function matchWakePhrase(
  transcript: string,
  preferredPhrase: string = 'Hey Aura'
): WakeMatchResult {
  const normalized = transcript
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) {
    return { matched: false, phrase: '', trailingCommand: '' };
  }

  const normalizedPreferred = preferredPhrase
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const phrases = Array.from(
    new Set([normalizedPreferred, ...DEFAULT_WAKE_ALIASES].filter(Boolean))
  ).sort((a, b) => b.length - a.length);

  for (const phrase of phrases) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(?:^|\\s)${escaped}(?:\\s+(.*))?$`, 'i');
    const match = normalized.match(regex);
    if (match) {
      if (SINGLE_WORD_WAKE_ALIASES.has(phrase) && normalized.split(' ').length > 3 && !normalized.startsWith(`${phrase} `)) {
        continue;
      }
      return {
        matched: true,
        phrase,
        trailingCommand: (match[1] || '').trim(),
      };
    }
  }

  return { matched: false, phrase: '', trailingCommand: '' };
}

export interface WakeWordControllerHandlers {
  onStatusChange: (status: 'idle' | 'listening' | 'paused' | 'denied' | 'unsupported' | 'error', detail?: string) => void;
  onWakeDetected: (trailingCommand: string) => void;
}

/**
 * Continuous lightweight wake-word listener using browser-local SpeechRecognition.
 * Never streams continuous microphone audio to Groq backend.
 */
export class WakeWordController {
  private recognition: any = null;
  private enabled = false;
  private paused = false;
  private preferredPhrase = 'Hey Aura';
  private handlers: WakeWordControllerHandlers | null = null;
  private restartTimer: number | null = null;
  private lastTriggerAt = 0;
  private networkErrorCount = 0;
  private recognitionLang = 'en-IN';

  setPreferredPhrase(phrase: string) {
    this.preferredPhrase = phrase || 'Hey Aura';
  }

  start(handlers: WakeWordControllerHandlers, preferredPhrase: string = 'Hey Aura') {
    this.handlers = handlers;
    this.preferredPhrase = preferredPhrase || 'Hey Aura';

    if (!isWakeWordSupported()) {
      this.enabled = false;
      handlers.onStatusChange(
        'unsupported',
        'Continuous browser wake-word detection is unavailable in this browser. You can use the microphone button directly.'
      );
      return;
    }

    this.enabled = true;
    this.paused = false;
    this.launchRecognition();
  }

  pause(reason: string = 'Paused while Aura is active') {
    this.paused = true;
    this.clearRestartTimer();
    this.stopRecognitionInstance();
    if (this.enabled) {
      this.handlers?.onStatusChange('paused', reason);
    }
  }

  resume() {
    if (!this.enabled) return;
    this.paused = false;
    this.launchRecognition();
  }

  stop() {
    this.enabled = false;
    this.paused = false;
    this.clearRestartTimer();
    this.stopRecognitionInstance();
    this.handlers?.onStatusChange('idle');
  }

  private clearRestartTimer() {
    if (this.restartTimer !== null) {
      window.clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
  }

  private stopRecognitionInstance() {
    if (this.recognition) {
      const ref = this.recognition;
      this.recognition = null;
      try {
        ref.onend = null;
        ref.onresult = null;
        ref.onerror = null;
        ref.abort();
      } catch {}
    }
  }

  private scheduleRestart(delayMs: number = 450) {
    this.clearRestartTimer();
    if (!this.enabled || this.paused) return;
    this.restartTimer = window.setTimeout(() => {
      if (this.enabled && !this.paused) {
        this.launchRecognition();
      }
    }, delayMs);
  }

  private launchRecognition() {
    if (!this.enabled || this.paused || this.recognition) return;
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    try {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = this.recognitionLang;
      rec.maxAlternatives = 3;

      rec.onstart = () => {
        this.networkErrorCount = 0;
        if (this.enabled && !this.paused) {
          this.handlers?.onStatusChange('listening', `Listening locally for "${this.preferredPhrase}"`);
        }
      };

      rec.onresult = (event: any) => {
        if (!this.enabled || this.paused) return;
        this.networkErrorCount = 0;
        const now = Date.now();
        if (now - this.lastTriggerAt < 2500) return;

        const startIdx = Math.max(0, event.resultIndex - 1);
        for (let i = startIdx; i < event.results.length; i++) {
          const result = event.results[i];
          if (!result) continue;
          const isFinal = Boolean(result.isFinal);
          const altCount = Math.min(result.length || 1, 3);

          for (let alt = 0; alt < altCount; alt++) {
            const transcript = result[alt]?.transcript || '';
            const prevTranscript = i > 0 ? event.results[i - 1]?.[0]?.transcript || '' : '';
            const candidates = prevTranscript ? [transcript, `${prevTranscript} ${transcript}`] : [transcript];

            for (const candidate of candidates) {
              const match = matchWakePhrase(candidate, this.preferredPhrase);
              if (match.matched) {
                this.lastTriggerAt = now;
                this.pause('Wake word heard — switching to voice command');
                this.handlers?.onWakeDetected(isFinal ? match.trailingCommand : '');
                return;
              }
            }
          }
        }
      };

      rec.onerror = (event: any) => {
        const errCode = event?.error;
        this.stopRecognitionInstance();
        if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
          this.enabled = false;
          this.handlers?.onStatusChange(
            'denied',
            'Microphone permission denied. Enable mic access in browser settings to use "Hey Aura".'
          );
          return;
        }
        if (errCode === 'language-not-supported') {
          this.recognitionLang = this.recognitionLang === 'en-IN' ? 'en-US' : '';
          this.scheduleRestart(350);
          return;
        }
        if (errCode === 'audio-capture') {
          this.handlers?.onStatusChange('error', 'No active microphone device was detected.');
          this.scheduleRestart(2500);
          return;
        }
        if (errCode === 'network') {
          this.networkErrorCount += 1;
          if (this.recognitionLang === 'en-IN' && this.networkErrorCount === 1) {
            this.recognitionLang = 'en-US';
          }
          if (this.networkErrorCount >= 2) {
            this.handlers?.onStatusChange(
              'error',
              'Browser speech recognition service failed (network/blocked). Try standard Chrome or tap the mic button directly.'
            );
            this.scheduleRestart(5000);
            return;
          }
          this.scheduleRestart(1200);
          return;
        }
        if (errCode === 'no-speech' || errCode === 'aborted') {
          this.scheduleRestart(350);
          return;
        }
        this.handlers?.onStatusChange('error', `Wake-word listener paused (${errCode || 'unknown error'}).`);
        this.scheduleRestart(1500);
      };

      rec.onend = () => {
        this.recognition = null;
        if (this.enabled && !this.paused) {
          this.scheduleRestart(400);
        }
      };

      this.recognition = rec;
      rec.start();
    } catch {
      this.recognition = null;
      this.scheduleRestart(1500);
    }
  }
}

