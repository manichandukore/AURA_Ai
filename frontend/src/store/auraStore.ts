import { create } from 'zustand';
import { ChatConversation, ChatMessage, ConversationState } from '../types';
import { auraService } from '../services/aura.service';
import { auraBridge } from '../services/auraBridge.service';
import { useAppStore } from './index';
import {
  BilingualVoiceController,
  MicPermissionState,
  WakeWordController,
  detectMessageLanguage,
  getMicrophonePermissionStatus,
  isEmergencyPhrase,
  isExplicitEndConversationPhrase,
  isSpeechSynthesisSupported,
  isVoiceInputSupported,
  isWakeWordSupported,
  speakWithPiperOrFallback,
  stopAllSpeech,
} from '../utils/auraVoice';

const voiceController = new BilingualVoiceController();
const wakeWordController = new WakeWordController();
let wakeResumeTimer: number | null = null;
let lastVoiceSubmitAt = 0;

export type WakeWordRuntimeStatus = 'idle' | 'listening' | 'paused' | 'denied' | 'unsupported' | 'error';

export interface AuraStoreState {
  isOpen: boolean;
  isFullScreen: boolean;
  conversations: ChatConversation[];
  activeConversationId: string;
  messages: ChatMessage[];
  inputText: string;
  pendingVoiceLanguage: 'en' | 'te' | null;
  isTyping: boolean;
  isListening: boolean;
  isTranscribing: boolean;
  isSpeaking: boolean;
  speakingMessageId: string | null;
  voiceOutputEnabled: boolean;
  autoSubmitVoice: boolean;
  wakeWordEnabled: boolean;
  wakePhrase: string;
  voiceSilenceTimeoutMs: number;
  wakeWordStatus: WakeWordRuntimeStatus;
  wakeWordStatusDetail: string;
  micPermissionStatus: MicPermissionState;
  hasWakeWordSupport: boolean;
  error: string | null;
  hasSpeechRecognition: boolean;
  hasSpeechSynthesis: boolean;

  // Continuous Conversation Machine
  conversationState: ConversationState;
  isContinuousMode: boolean;
  continuousTranscript: string;

  // Actions
  openAura: (initialText?: string) => void;
  closeAura: () => void;
  toggleAura: () => void;
  setFullScreen: (full: boolean) => void;
  toggleFullScreen: () => void;
  setInputText: (text: string) => void;
  initAura: () => Promise<void>;
  startContinuousConversation: (language?: 'en' | 'te') => Promise<void>;
  pauseContinuousConversation: () => void;
  resumeContinuousConversation: () => void;
  interruptSpeaking: () => void;
  endContinuousConversation: (reason?: string) => Promise<void>;
  syncVoicePreferences: () => Promise<void>;
  refreshMicPermission: () => Promise<MicPermissionState>;
  setVoicePreferences: (prefs: {
    wakeWordEnabled?: boolean;
    wakePhrase?: string;
    voiceOutputEnabled?: boolean;
    autoSubmitVoice?: boolean;
    voiceSilenceTimeoutMs?: number;
  }) => Promise<void>;
  startWakeWordListener: () => void;
  stopWakeWordListener: () => void;
  sendMessage: (textToSend?: string, overrideLang?: 'en' | 'te') => Promise<void>;
  askAuraNextMedicine: () => Promise<void>;
  confirmDraft: (
    messageId: string,
    actionId?: string,
    draftType?: string,
    updates?: Record<string, any>
  ) => Promise<void>;
  cancelDraft: (messageId: string, actionId?: string) => Promise<void>;
  startListening: () => void;
  stopListening: () => void;
  speakMessage: (messageId: string, text: string) => void;
  stopSpeaking: () => void;
  toggleVoiceOutput: () => void;
  newConsultation: () => void;
  clearError: () => void;
}

function scheduleWakeResumeIfEnabled(get: () => AuraStoreState, delayMs: number = 700) {
  if (wakeResumeTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(wakeResumeTimer);
    wakeResumeTimer = null;
  }
  if (!get().wakeWordEnabled || typeof window === 'undefined') return;
  wakeResumeTimer = window.setTimeout(() => {
    const state = get();
    if (
      state.wakeWordEnabled &&
      !state.isListening &&
      !state.isTranscribing &&
      !state.isSpeaking &&
      !state.isTyping
    ) {
      wakeWordController.resume();
    }
  }, delayMs);
}

export const useAuraStore = create<AuraStoreState>((set, get) => ({
  isOpen: false,
  isFullScreen: false,
  conversations: [],
  activeConversationId: 'conv_today',
  messages: [],
  inputText: '',
  pendingVoiceLanguage: null,
  isTyping: false,
  isListening: false,
  isTranscribing: false,
  isSpeaking: false,
  speakingMessageId: null,
  voiceOutputEnabled: true,
  autoSubmitVoice: true,
  wakeWordEnabled: false,
  wakePhrase: 'Hey Aura',
  voiceSilenceTimeoutMs: 1800,
  wakeWordStatus: isWakeWordSupported() ? 'idle' : 'unsupported',
  wakeWordStatusDetail: isWakeWordSupported()
    ? 'Wake-word standby'
    : 'Continuous browser wake-word detection is not supported in this browser.',
  micPermissionStatus: 'prompt',
  hasWakeWordSupport: isWakeWordSupported(),
  error: null,
  hasSpeechRecognition: isVoiceInputSupported(),
  hasSpeechSynthesis: isSpeechSynthesisSupported(),

  // Continuous Conversation Machine
  conversationState: 'IDLE',
  isContinuousMode: false,
  continuousTranscript: '',

  openAura: (initialText?: string) => {
    get().stopSpeaking();
    set({ isOpen: true, error: null });
    if (initialText !== undefined) {
      set({ inputText: initialText });
    }
    if (get().conversations.length === 0) {
      void get().initAura();
    }
  },

  refreshMicPermission: async () => {
    const perm = await getMicrophonePermissionStatus();
    set({ micPermissionStatus: perm });
    return perm;
  },

  syncVoicePreferences: async () => {
    const prefs = useAppStore.getState().user?.preferences;
    const perm = await getMicrophonePermissionStatus();
    if (!prefs) {
      set({ micPermissionStatus: perm });
      return;
    }

    const nextWakeEnabled = Boolean(prefs.wakeWordEnabled);
    const nextPhrase = prefs.wakePhrase || 'Hey Aura';
    set({
      voiceOutputEnabled: prefs.autoVoiceResponse ?? true,
      autoSubmitVoice: prefs.autoSubmitVoice ?? true,
      wakeWordEnabled: nextWakeEnabled,
      wakePhrase: nextPhrase,
      voiceSilenceTimeoutMs: prefs.voiceSilenceTimeoutMs ?? 1800,
      micPermissionStatus: perm,
    });

    wakeWordController.setPreferredPhrase(nextPhrase);
    if (nextWakeEnabled && perm !== 'denied') {
      const state = get();
      if (!state.isListening && !state.isTranscribing && !state.isSpeaking && !state.isTyping) {
        get().startWakeWordListener();
      }
    } else {
      get().stopWakeWordListener();
    }
  },

  setVoicePreferences: async (prefs) => {
    const patchPayload: Record<string, any> = {};
    if (prefs.wakeWordEnabled !== undefined) {
      patchPayload.wakeWordEnabled = prefs.wakeWordEnabled;
      set({ wakeWordEnabled: prefs.wakeWordEnabled });
    }
    if (prefs.wakePhrase !== undefined) {
      patchPayload.wakePhrase = prefs.wakePhrase;
      set({ wakePhrase: prefs.wakePhrase });
      wakeWordController.setPreferredPhrase(prefs.wakePhrase);
    }
    if (prefs.voiceOutputEnabled !== undefined) {
      patchPayload.autoVoiceResponse = prefs.voiceOutputEnabled;
      set({ voiceOutputEnabled: prefs.voiceOutputEnabled });
      if (!prefs.voiceOutputEnabled) get().stopSpeaking();
    }
    if (prefs.autoSubmitVoice !== undefined) {
      patchPayload.autoSubmitVoice = prefs.autoSubmitVoice;
      set({ autoSubmitVoice: prefs.autoSubmitVoice });
    }
    if (prefs.voiceSilenceTimeoutMs !== undefined) {
      patchPayload.voiceSilenceTimeoutMs = prefs.voiceSilenceTimeoutMs;
      set({ voiceSilenceTimeoutMs: prefs.voiceSilenceTimeoutMs });
    }

    if (prefs.wakeWordEnabled === true) {
      // Request mic permission cleanly when user explicitly enables wake word
      try {
        if (navigator.mediaDevices?.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          stream.getTracks().forEach((t) => t.stop());
        }
      } catch {
        const perm = await getMicrophonePermissionStatus();
        set({
          micPermissionStatus: perm,
          wakeWordEnabled: false,
          wakeWordStatus: 'denied',
          wakeWordStatusDetail: 'Microphone permission denied. Please allow microphone access to enable "Hey Aura".',
        });
        useAppStore.getState().addToast({
          type: 'error',
          title: 'Microphone Permission Required',
          message: 'Please allow microphone access in your browser to use Wake Word Activation.',
        });
        return;
      }
      await get().refreshMicPermission();
      get().startWakeWordListener();
    } else if (prefs.wakeWordEnabled === false) {
      get().stopWakeWordListener();
    }

    try {
      await useAppStore.getState().updateUserPreferences(patchPayload);
    } catch {
      // Non-fatal if offline; local state remains updated
    }
  },

  startWakeWordListener: () => {
    if (!isWakeWordSupported()) {
      set({
        wakeWordStatus: 'unsupported',
        wakeWordStatusDetail:
          'Continuous browser wake-word detection is not supported in this browser. Use the mic button directly.',
      });
      return;
    }

    wakeWordController.start(
      {
        onStatusChange: (status, detail) => {
          set({
            wakeWordStatus: status,
            wakeWordStatusDetail: detail || '',
            ...(status === 'denied' ? { wakeWordEnabled: false, micPermissionStatus: 'denied' } : {}),
          });
        },
        onWakeDetected: (trailingCommand) => {
          get().openAura();
          if (trailingCommand && trailingCommand.split(/\s+/).length >= 3 && !get().isTyping) {
            set({ inputText: trailingCommand, pendingVoiceLanguage: 'en' });
            void get().sendMessage(trailingCommand, 'en');
          } else {
            // Brief yield so browser SpeechRecognition releases the audio device before MediaRecorder acquires it
            window.setTimeout(() => {
              if (!get().isListening && !get().isTranscribing && !get().isTyping) {
                get().startListening();
              }
            }, 180);
          }
        },
      },
      get().wakePhrase
    );
  },

  stopWakeWordListener: () => {
    if (wakeResumeTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(wakeResumeTimer);
      wakeResumeTimer = null;
    }
    wakeWordController.stop();
    set({
      wakeWordStatus: isWakeWordSupported() ? 'idle' : 'unsupported',
      wakeWordStatusDetail: 'Wake-word listening stopped.',
    });
  },

  closeAura: () => {
    voiceController.abort();
    get().stopSpeaking();
    set({
      isOpen: false,
      isFullScreen: false,
      isListening: false,
      isTranscribing: false,
      isContinuousMode: false,
      conversationState: 'IDLE',
    });
    scheduleWakeResumeIfEnabled(get, 650);
  },

  startContinuousConversation: async (language?: 'en' | 'te') => {
    get().stopSpeaking();
    voiceController.abort();
    set({
      isOpen: true,
      isContinuousMode: true,
      conversationState: 'STARTING',
      error: null,
    });

    try {
      const session = await auraService.startContinuousConversation(language);
      set((state) => {
        const existingConv = state.conversations.find((c) => c.id === session.sessionId);
        const newConv = existingConv || {
          id: session.sessionId,
          title: session.title,
          lastMessageSnippet: session.initialMessage.content.slice(0, 60) + '...',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        return {
          activeConversationId: session.sessionId,
          conversations: existingConv ? state.conversations : [newConv, ...state.conversations],
          messages: [...state.messages, session.initialMessage],
          conversationState: 'RESPONDING',
        };
      });

      if (get().voiceOutputEnabled && session.initialMessage.content) {
        await speakWithPiperOrFallback(session.initialMessage.content, {
          onStart: () => {
            set({ isSpeaking: true, speakingMessageId: session.initialMessage.id });
          },
          onEnd: () => {
            set({ isSpeaking: false, speakingMessageId: null });
            if (
              get().isContinuousMode &&
              get().conversationState !== 'PAUSED' &&
              get().conversationState !== 'ENDED'
            ) {
              set({ conversationState: 'LISTENING' });
              get().startListening();
            }
          },
          onError: () => {
            set({ isSpeaking: false, speakingMessageId: null });
            if (
              get().isContinuousMode &&
              get().conversationState !== 'PAUSED' &&
              get().conversationState !== 'ENDED'
            ) {
              set({ conversationState: 'LISTENING' });
              get().startListening();
            }
          },
        });
      } else {
        set({ conversationState: 'LISTENING' });
        get().startListening();
      }
    } catch (err: any) {
      console.error('Failed to start continuous conversation:', err);
      set({
        conversationState: 'ERROR',
        error: 'Failed to start continuous conversation session',
      });
      useAppStore.getState().addToast({
        type: 'error',
        title: 'Conversation Notice',
        message: 'Could not connect continuous conversation. You can still chat or use the microphone button directly.',
      });
    }
  },

  pauseContinuousConversation: () => {
    voiceController.stop();
    get().stopSpeaking();
    set({
      conversationState: 'PAUSED',
      isListening: false,
    });
  },

  resumeContinuousConversation: () => {
    set({
      conversationState: 'LISTENING',
    });
    get().startListening();
  },

  interruptSpeaking: () => {
    stopAllSpeech();
    set({
      isSpeaking: false,
      speakingMessageId: null,
      conversationState: 'INTERRUPTED',
    });
    window.setTimeout(() => {
      const state = get();
      if (
        state.isContinuousMode &&
        state.conversationState !== 'PAUSED' &&
        state.conversationState !== 'ENDED'
      ) {
        set({ conversationState: 'LISTENING' });
        get().startListening();
      }
    }, 160);
  },

  endContinuousConversation: async (reason?: string) => {
    voiceController.abort();
    get().stopSpeaking();
    set({ conversationState: 'ENDING' });
    const activeId = get().activeConversationId;

    try {
      const res = await auraService.endContinuousConversation(activeId, reason);
      const farewellMsg: ChatMessage = {
        id: `msg_farewell_${Date.now()}`,
        conversationId: activeId,
        sender: 'aura',
        content: res.farewellMessage,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      set((state) => ({
        messages: [...state.messages, farewellMsg],
        conversationState: 'ENDED',
        isContinuousMode: false,
        isListening: false,
      }));

      if (get().voiceOutputEnabled) {
        await speakWithPiperOrFallback(res.farewellMessage, {
          onStart: () => set({ isSpeaking: true, speakingMessageId: farewellMsg.id }),
          onEnd: () => set({ isSpeaking: false, speakingMessageId: null }),
          onError: () => set({ isSpeaking: false, speakingMessageId: null }),
        });
      }
    } catch {
      set({
        conversationState: 'ENDED',
        isContinuousMode: false,
        isListening: false,
        isSpeaking: false,
      });
    }
  },

  toggleAura: () => {
    if (get().isOpen) {
      get().closeAura();
    } else {
      get().openAura();
    }
  },

  setFullScreen: (full: boolean) => set({ isFullScreen: full }),
  toggleFullScreen: () => set((state) => ({ isFullScreen: !state.isFullScreen })),

  setInputText: (text: string) =>
    set({
      inputText: text,
      pendingVoiceLanguage: null,
    }),

  initAura: async () => {
    try {
      const convs = await auraService.getConversations();
      if (convs && convs.length > 0) {
        set({ conversations: convs, activeConversationId: convs[0].id });
        const msgs = await auraService.getMessages(convs[0].id);
        set({ messages: msgs });
      } else {
        // Create an initial welcome conversation
        const initialConvId = `conv_${Date.now()}`;
        const user = useAppStore.getState().user;
        const seniorName = user?.name ? user.name.split(' ')[0] : 'elder';
        const welcomeMessage: ChatMessage = {
          id: `msg_welcome_${Date.now()}`,
          conversationId: initialConvId,
          sender: 'aura',
          content: `Namaste ${seniorName} ji! I am Aura, your clinical wellness companion. How can I assist your health today? You can ask about your medication schedules, describe any discomfort for your Body Map, or request an explanation of your lab reports.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        const initialConv: ChatConversation = {
          id: initialConvId,
          title: 'Daily Health Consultation',
          lastMessageSnippet: welcomeMessage.content.slice(0, 60) + '...',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set({
          conversations: [initialConv],
          activeConversationId: initialConvId,
          messages: [welcomeMessage],
        });
      }
    } catch (err: any) {
      console.error('Failed to initialize Aura session:', err);
      // Fallback welcome message
      const initialConvId = `conv_${Date.now()}`;
      set({
        conversations: [{
          id: initialConvId,
          title: 'Consultation with Aura',
          lastMessageSnippet: 'Ready for your health inquiries...',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }],
        activeConversationId: initialConvId,
        messages: [{
          id: `msg_fallback_${Date.now()}`,
          conversationId: initialConvId,
          sender: 'aura',
          content: 'Namaste! I am Aura, your senior wellness companion. How are you feeling today?',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }],
      });
    }
  },

  sendMessage: async (textToSend?: string, overrideLang?: 'en' | 'te') => {
    const text = (textToSend ?? get().inputText).trim();
    if (!text || get().isTyping) return;

    // Interrupt any active voice output or input cleanly
    wakeWordController.pause('Processing your request');
    if (get().isListening) {
      get().stopListening();
    }
    get().stopSpeaking();

    const voiceHint = overrideLang ?? (!textToSend ? get().pendingVoiceLanguage : null);
    const detectedLang = detectMessageLanguage(text);
    const effectiveLang: 'en' | 'te' | undefined =
      detectedLang === 'te' || voiceHint === 'te' ? 'te' : undefined;

    const convId = get().activeConversationId || 'conv_today';
    const tempUserMsgId = `temp_user_${Date.now()}`;
    const userMsg: ChatMessage = {
      id: tempUserMsgId,
      conversationId: convId,
      sender: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    // Optimistically append user message and clear input
    set((state) => ({
      messages: [...state.messages, userMsg],
      inputText: '',
      pendingVoiceLanguage: null,
      isTyping: true,
      error: null,
    }));

    try {
      let confirmedUserMsg: ChatMessage | null = null;
      let auraMsg: ChatMessage | null = null;
      let isExplicitEnd = false;

      if (get().isContinuousMode) {
        set({ conversationState: 'PROCESSING' });
        const res = await auraService.sendContinuousMessage(convId, text, effectiveLang);
        confirmedUserMsg = res.userMessage;
        auraMsg = res.auraMessage;
        isExplicitEnd = Boolean(res.isExplicitEnd || res.conversationState === 'ENDED');
      } else {
        const response = await auraService.sendMessage(convId, text, effectiveLang);
        confirmedUserMsg = response.userMsg;
        auraMsg = response.auraMsg;
      }

      // Replace temp user message with server-confirmed message, and append aura message
      set((state) => {
        const filtered = state.messages.filter((m) => m.id !== tempUserMsgId);
        return {
          messages: [...filtered, confirmedUserMsg || userMsg, auraMsg],
          isTyping: false,
        };
      });

      // Update snippet in conversation list
      set((state) => ({
        conversations: state.conversations.map((c) =>
          c.id === convId
            ? { ...c, lastMessageSnippet: auraMsg ? auraMsg.content.slice(0, 60) + '...' : '', updatedAt: new Date().toISOString() }
            : c
        ),
      }));

      // Continuous conversation ending vs speaking flow
      if (isExplicitEnd) {
        set({ conversationState: 'ENDING' });
        if (get().voiceOutputEnabled && auraMsg && auraMsg.content) {
          await speakWithPiperOrFallback(auraMsg.content, {
            onStart: () => set({ isSpeaking: true, speakingMessageId: auraMsg?.id || null }),
            onEnd: () => {
              set({
                isSpeaking: false,
                speakingMessageId: null,
                isContinuousMode: false,
                conversationState: 'ENDED',
                isListening: false,
              });
            },
            onError: () => {
              set({
                isSpeaking: false,
                speakingMessageId: null,
                isContinuousMode: false,
                conversationState: 'ENDED',
                isListening: false,
              });
            },
          });
        } else {
          set({
            isContinuousMode: false,
            conversationState: 'ENDED',
            isListening: false,
          });
        }
      } else if (get().isContinuousMode) {
        set({ conversationState: 'RESPONDING' });
        if (get().voiceOutputEnabled && auraMsg && auraMsg.content) {
          await speakWithPiperOrFallback(auraMsg.content, {
            onStart: () => set({ isSpeaking: true, speakingMessageId: auraMsg?.id || null }),
            onEnd: () => {
              set({ isSpeaking: false, speakingMessageId: null });
              if (
                get().isContinuousMode &&
                get().conversationState !== 'PAUSED' &&
                get().conversationState !== 'ENDED'
              ) {
                set({ conversationState: 'LISTENING' });
                get().startListening();
              }
            },
            onError: () => {
              set({ isSpeaking: false, speakingMessageId: null });
              if (
                get().isContinuousMode &&
                get().conversationState !== 'PAUSED' &&
                get().conversationState !== 'ENDED'
              ) {
                set({ conversationState: 'LISTENING' });
                get().startListening();
              }
            },
          });
        } else {
          window.setTimeout(() => {
            if (
              get().isContinuousMode &&
              get().conversationState !== 'PAUSED' &&
              get().conversationState !== 'ENDED'
            ) {
              set({ conversationState: 'LISTENING' });
              get().startListening();
            }
          }, 1500);
        }
      } else {
        // Standard discrete turn voice reply
        if (get().voiceOutputEnabled && auraMsg && auraMsg.content) {
          get().speakMessage(auraMsg.id, auraMsg.content);
        } else {
          scheduleWakeResumeIfEnabled(get);
        }
      }

      // Check attachments for screen navigation, SOS alerts, or form modal directives
      if (auraMsg?.attachments) {
        auraBridge.handleAuraAttachments(auraMsg.attachments);
        if (auraMsg.attachments.some((a) => a.type === 'sos')) {
          auraBridge.notifyDataChanged('sos', 'created');
        }
      }
    } catch (err: any) {
      console.error('Error sending message to Aura:', err);
      set({ isTyping: false });

      const detail = err.response?.data?.detail;
      const isLlmUnconfigured =
        detail && (detail.includes('LLM_NOT_CONFIGURED') || detail.includes('LLM credentials are not configured'));

      const errorReply: ChatMessage = {
        id: `err_${Date.now()}`,
        conversationId: convId,
        sender: 'aura',
        content: isLlmUnconfigured
          ? 'Live LLM credentials are not configured in this environment. I am operating with deterministic clinical safety guardrails to assist with your health records.'
          : 'I encountered an issue processing your request. Please check your network connection and try again.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      set((state) => ({
        messages: [...state.messages, errorReply],
        error: isLlmUnconfigured ? 'LLM_NOT_CONFIGURED' : 'Network Error',
      }));

      useAppStore.getState().addToast({
        type: isLlmUnconfigured ? 'info' : 'error',
        title: isLlmUnconfigured ? 'Aura Guidance' : 'Connection Notice',
        message: isLlmUnconfigured
          ? 'Operating in deterministic clinical safety mode.'
          : 'Could not reach the assistant service.',
      });
    }
  },

  confirmDraft: async (
    messageId: string,
    actionId?: string,
    draftType?: string,
    updates?: Record<string, any>
  ) => {
    try {
      const targetDraft = get().messages.find((m) => m.id === messageId)?.structuredDraft;
      if (actionId) {
        await auraService.confirmAction(actionId, updates);
      } else {
        await auraService.confirmSymptomDraft(messageId, updates);
      }

      set((state) => ({
        messages: state.messages.map((m) =>
          m.id === messageId && m.structuredDraft
            ? {
                ...m,
                structuredDraft: {
                  ...m.structuredDraft,
                  data: updates ? { ...m.structuredDraft.data, ...updates } : m.structuredDraft.data,
                  confirmed: true,
                  status: 'confirmed',
                },
              }
            : m
        ),
      }));

      // Invalidate and refresh application queries across screens
      auraBridge.notifyDataChanged(draftType || targetDraft?.type || 'health_record', 'confirmed');

      useAppStore.getState().addToast({
        type: 'success',
        title: 'Record Saved to Health Portal',
        message: 'Your health record was verified and synchronized successfully.',
      });
    } catch (err: any) {
      console.error('Error confirming draft record:', err);
      useAppStore.getState().addToast({
        type: 'error',
        title: 'Confirmation Failed',
        message: err.response?.data?.detail || 'Could not commit draft record to database.',
      });
    }
  },

  cancelDraft: async (messageId: string, actionId?: string) => {
    try {
      if (actionId) {
        await auraService.cancelAction(actionId);
      }
      set((state) => ({
        messages: state.messages.map((m) =>
          m.id === messageId && m.structuredDraft
            ? {
                ...m,
                structuredDraft: {
                  ...m.structuredDraft,
                  status: 'discarded',
                },
              }
            : m
        ),
      }));

      useAppStore.getState().addToast({
        type: 'info',
        title: 'Draft Cancelled',
        message: 'The proposed record change was discarded.',
      });
    } catch (err: any) {
      console.error('Error cancelling draft:', err);
      // Mark locally as discarded anyway
      set((state) => ({
        messages: state.messages.map((m) =>
          m.id === messageId && m.structuredDraft
            ? {
                ...m,
                structuredDraft: {
                  ...m.structuredDraft,
                  status: 'discarded',
                },
              }
            : m
        ),
      }));
    }
  },

  askAuraNextMedicine: async () => {
    set({ isOpen: true, voiceOutputEnabled: true, error: null });
    if (get().conversations.length === 0) {
      await get().initAura();
    }
    await get().sendMessage('What is my next medicine, and when should I take it?');
  },

  startListening: () => {
    if (!isVoiceInputSupported()) {
      useAppStore.getState().addToast({
        type: 'warning',
        title: 'Speech Recognition Unavailable',
        message: 'Voice input is not supported in this browser. Please type your query in English or Telugu.',
      });
      return;
    }

    wakeWordController.pause('Listening for your voice request');
    get().stopSpeaking();

    voiceController.start(
      {
        onListeningChange: (isListening) => {
          set({ isListening });
          if (isListening && get().isContinuousMode) {
            set({ conversationState: 'LISTENING' });
          }
          if (!isListening && !get().isTranscribing && !get().isTyping && !get().isSpeaking) {
            scheduleWakeResumeIfEnabled(get);
          }
        },
        onTranscribingChange: (isTranscribing) => {
          set({ isTranscribing });
          if (isTranscribing && get().isContinuousMode) {
            set({ conversationState: 'PROCESSING' });
          }
          if (!isTranscribing && !get().isListening && !get().isTyping && !get().isSpeaking) {
            scheduleWakeResumeIfEnabled(get);
          }
        },
        onInterimTranscript: (interimText) => {
          set({ inputText: interimText, continuousTranscript: interimText });
        },
        onTranscript: (transcript, detectedLang) => {
          const resolvedLang = detectedLang || detectMessageLanguage(transcript);
          const existing = get().inputText.trim();
          const combined =
            existing && existing !== transcript.trim() ? `${existing} ${transcript}` : transcript;

          set({
            inputText: combined,
            continuousTranscript: combined,
            pendingVoiceLanguage: resolvedLang,
          });

          const now = Date.now();
          const isExplicitEnd =
            isExplicitEndConversationPhrase(transcript) || isExplicitEndConversationPhrase(combined);
          const shouldSubmit =
            get().isContinuousMode ||
            get().autoSubmitVoice ||
            isEmergencyPhrase(transcript) ||
            isEmergencyPhrase(combined) ||
            isExplicitEnd;

          if (shouldSubmit && !get().isTyping && now - lastVoiceSubmitAt > 800) {
            lastVoiceSubmitAt = now;
            if (get().isContinuousMode) {
              set({ conversationState: isExplicitEnd ? 'ENDING' : 'PROCESSING' });
            }
            void get().sendMessage(combined, resolvedLang);
          }
        },
        onNoSpeech: () => {
          if (
            get().isContinuousMode &&
            get().conversationState === 'LISTENING' &&
            !get().isSpeaking &&
            !get().isTyping
          ) {
            window.setTimeout(() => {
              const state = get();
              if (
                state.isContinuousMode &&
                state.conversationState === 'LISTENING' &&
                !state.isSpeaking &&
                !state.isTyping
              ) {
                get().startListening();
              }
            }, 350);
          }
        },
        onError: (title, message, type = 'warning') => {
          if (title.toLowerCase().includes('permission denied')) {
            set({ micPermissionStatus: 'denied', conversationState: 'ERROR' });
          }
          useAppStore.getState().addToast({ type, title, message });
          scheduleWakeResumeIfEnabled(get);
        },
      },
      {
        silenceTimeoutMs: get().voiceSilenceTimeoutMs,
        continuous: get().isContinuousMode,
      }
    );
  },

  stopListening: () => {
    voiceController.stop();
  },

  speakMessage: (messageId: string, text: string) => {
    if (get().isSpeaking && get().speakingMessageId === messageId) {
      get().stopSpeaking();
      return;
    }

    get().stopSpeaking();
    wakeWordController.pause('Paused while Aura is speaking');

    void speakWithPiperOrFallback(text, {
      onStart: () => {
        wakeWordController.pause('Paused while Aura is speaking');
        set({ isSpeaking: true, speakingMessageId: messageId });
      },
      onEnd: () => {
        set({ isSpeaking: false, speakingMessageId: null });
        scheduleWakeResumeIfEnabled(get, 750);
      },
      onError: (e) => {
        console.warn('Speech synthesis error:', e);
        set({ isSpeaking: false, speakingMessageId: null });
        scheduleWakeResumeIfEnabled(get, 750);
      },
    });
  },

  stopSpeaking: () => {
    stopAllSpeech();
    set({ isSpeaking: false, speakingMessageId: null });
    scheduleWakeResumeIfEnabled(get, 650);
  },

  toggleVoiceOutput: () => {
    const next = !get().voiceOutputEnabled;
    if (!next) {
      get().stopSpeaking();
    }
    set({ voiceOutputEnabled: next });
    void useAppStore.getState().updateUserPreferences({ autoVoiceResponse: next }).catch(() => {});
  },

  newConsultation: () => {
    const newConvId = `conv_${Date.now()}`;
    const user = useAppStore.getState().user;
    const seniorName = user?.name ? user.name.split(' ')[0] : 'elder';
    const welcomeMessage: ChatMessage = {
      id: `msg_welcome_${Date.now()}`,
      conversationId: newConvId,
      sender: 'aura',
      content: `Good day, ${seniorName} ji! Starting a fresh consultation. How can I help you right now?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    const newConv: ChatConversation = {
      id: newConvId,
      title: 'New Health Consultation',
      lastMessageSnippet: welcomeMessage.content.slice(0, 60) + '...',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    set((state) => ({
      conversations: [newConv, ...state.conversations],
      activeConversationId: newConvId,
      messages: [welcomeMessage],
      inputText: '',
      error: null,
    }));
  },

  clearError: () => set({ error: null }),
}));

