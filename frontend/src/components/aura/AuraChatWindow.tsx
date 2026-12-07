import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Bot,
  Sparkles,
  Maximize2,
  Minimize2,
  X,
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Square,
  Info,
  ShieldCheck,
  RotateCcw,
  SlidersHorizontal,
  Play,
  Pause,
  PhoneOff,
  Radio,
} from 'lucide-react';
import { useAuraStore } from '../../store/auraStore';
import { useAppStore } from '../../store';
import { AuraMessageText } from './AuraMessageText';
import { AuraDraftEditorCard } from './AuraDraftEditorCard';
import { AuraEmergencyBanner, isEmergencyMessage } from './AuraEmergencyBanner';
import { detectMessageLanguage } from '../../utils/auraVoice';

export const AuraChatWindow: React.FC = () => {
  const { user } = useAppStore();
  const {
    isOpen,
    isFullScreen,
    messages,
    inputText,
    isTyping,
    isListening,
    isTranscribing,
    isSpeaking,
    speakingMessageId,
    voiceOutputEnabled,
    autoSubmitVoice,
    wakeWordEnabled,
    wakePhrase,
    voiceSilenceTimeoutMs,
    wakeWordStatus,
    wakeWordStatusDetail,
    micPermissionStatus,
    hasWakeWordSupport,
    error,
    hasSpeechRecognition,
    hasSpeechSynthesis,
    conversationState,
    isContinuousMode,
    continuousTranscript,
    closeAura,
    toggleFullScreen,
    setInputText,
    setVoicePreferences,
    stopWakeWordListener,
    sendMessage,
    confirmDraft,
    cancelDraft,
    startListening,
    stopListening,
    speakMessage,
    stopSpeaking,
    startContinuousConversation,
    pauseContinuousConversation,
    resumeContinuousConversation,
    interruptSpeaking,
    endContinuousConversation,
    toggleVoiceOutput,
    newConsultation,
    clearError,
  } = useAuraStore();

  const [showVoiceSettings, setShowVoiceSettings] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to latest message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, isOpen]);

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 150);
    }
  }, [isOpen]);

  const location = useLocation();
  if (!isOpen || location.pathname === '/aura') return null;

  const handleSend = (text?: string) => {
    const toSend = text || inputText;
    if (!toSend.trim() || isTyping) return;
    sendMessage(toSend);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const QUICK_PROMPTS = [
    'Check today’s medicines',
    'Add headache to body map',
    'Add dolo at 9:00 PM today',
    'నాకు తలనొప్పిగా ఉంది',
  ];

  return (
    <>
      {/* Backdrop for Full Screen mode */}
      {isFullScreen && (
        <div
          role="presentation"
          onClick={toggleFullScreen}
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-40 transition-opacity print:hidden"
        />
      )}

      {/* Main Chat Window Panel */}
      <section
        role="dialog"
        aria-label="Aura AI Clinical Assistant"
        aria-modal="true"
        className={`bg-white border border-[#DCE4EC] shadow-2xl z-50 flex flex-col overflow-hidden transition-all duration-200 print:hidden ${
          isFullScreen
            ? 'fixed inset-2 sm:inset-6 lg:inset-10 rounded-2xl'
            : 'fixed inset-x-2 bottom-2 top-16 sm:top-auto sm:inset-x-auto sm:bottom-24 sm:right-6 sm:w-[410px] sm:h-[590px] max-h-[calc(100vh-100px)] rounded-2xl'
        }`}
      >
        {/* ================================================================= */}
        {/* HEADER                                                            */}
        {/* ================================================================= */}
        <header className="px-4 py-3 bg-[#F2F6FA] border-b border-[#DCE4EC] flex items-center justify-between shrink-0 select-none">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#285F9C] text-white flex items-center justify-center font-bold shadow-xs shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm text-[#24364B] truncate">Aura Assistant</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white text-[#285F9C] font-semibold border border-[#DCE4EC] shrink-0">
                  AI v2.4
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-[#526274] truncate">
                {isListening ? (
                  <span className="text-red-600 font-semibold flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-red-600 animate-ping inline-block" />
                    Listening (English / తెలుగు)...
                  </span>
                ) : isTranscribing ? (
                  <span className="text-[#285F9C] font-semibold flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#285F9C] animate-pulse inline-block" />
                    Detecting language & transcribing...
                  </span>
                ) : isSpeaking ? (
                  <span className="text-teal-700 font-semibold flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-teal-600 animate-pulse inline-block" />
                    Reading aloud...
                  </span>
                ) : wakeWordStatus === 'listening' ? (
                  <span className="text-[#0F766E] font-semibold flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#0F766E] animate-pulse inline-block" />
                    Say &ldquo;{wakePhrase}&rdquo; • Standby
                  </span>
                ) : (
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#3B8664] inline-block" />
                    English & తెలుగు • Voice & Text
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Header Controls */}
          <div className="flex items-center gap-1 shrink-0">
            {/* Voice Settings Toggle */}
            <button
              type="button"
              onClick={() => setShowVoiceSettings((v) => !v)}
              title="Voice & Wake Word Settings"
              aria-label="Toggle voice and wake word settings"
              className={`p-1.5 rounded-lg transition-colors ${
                showVoiceSettings
                  ? 'text-[#285F9C] bg-white shadow-xs'
                  : 'text-[#526274] hover:bg-white hover:text-[#285F9C]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            {/* New Consultation */}
            <button
              type="button"
              onClick={newConsultation}
              title="Start fresh consultation"
              aria-label="Start fresh consultation"
              className="p-1.5 rounded-lg text-[#526274] hover:bg-white hover:text-[#285F9C] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Read Aloud Toggle */}
            {hasSpeechSynthesis && (
              <button
                type="button"
                onClick={toggleVoiceOutput}
                title={voiceOutputEnabled ? 'Voice responses ON (Click to turn off)' : 'Voice responses OFF (Click to turn on)'}
                aria-label={voiceOutputEnabled ? 'Mute automatic voice' : 'Enable automatic voice'}
                className={`p-1.5 rounded-lg transition-colors ${
                  voiceOutputEnabled
                    ? 'text-[#285F9C] bg-white shadow-xs font-semibold'
                    : 'text-[#526274] hover:bg-white'
                }`}
              >
                {voiceOutputEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 opacity-70" />}
              </button>
            )}

            {/* Fullscreen Expand / Restore */}
            <button
              type="button"
              onClick={toggleFullScreen}
              title={isFullScreen ? 'Compact window' : 'Expand full screen'}
              aria-label={isFullScreen ? 'Compact window' : 'Expand full screen'}
              className="p-1.5 rounded-lg text-[#526274] hover:bg-white hover:text-[#285F9C] transition-colors"
            >
              {isFullScreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            {/* Close */}
            <button
              type="button"
              onClick={closeAura}
              title="Close Aura"
              aria-label="Close Aura assistant"
              className="p-1.5 rounded-lg text-[#526274] hover:bg-white hover:text-red-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Clinical Boundary Notice */}
        <div className="bg-[#EBF2FA] px-3.5 py-1.5 border-b border-[#DCE4EC] flex items-center justify-between text-[11px] text-[#526274] shrink-0">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            <Info className="w-3.5 h-3.5 text-[#285F9C] shrink-0" />
            <span className="truncate">Non-diagnostic companion. Records verify with your doctor.</span>
          </div>
          <span className="text-[10px] text-[#285F9C] font-semibold shrink-0 ml-1">100% Patient Control</span>
        </div>

        {/* ================================================================= */}
        {/* CONTINUOUS CONVERSATION CONTROLS & STATE DISPLAY                 */}
        {/* ================================================================= */}
        {isContinuousMode ? (
          <div className="bg-[#F0FDF4] border-b border-[#BBF7D0] px-3.5 py-2.5 flex flex-col gap-2 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {/* State Badge with accessible colors and live indicators */}
                {conversationState === 'LISTENING' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600 text-white font-bold text-xs shadow-xs">
                    <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping inline-block" />
                    <span>Listening (తెలుగు / EN)</span>
                  </span>
                ) : conversationState === 'PROCESSING' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-600 text-white font-bold text-xs shadow-xs">
                    <Bot className="w-3.5 h-3.5 animate-spin" />
                    <span>Aura Thinking...</span>
                  </span>
                ) : conversationState === 'RESPONDING' || isSpeaking ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-700 text-white font-bold text-xs shadow-xs">
                    <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                    <span>Aura Speaking...</span>
                  </span>
                ) : conversationState === 'INTERRUPTED' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500 text-white font-bold text-xs shadow-xs">
                    <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping inline-block" />
                    <span>Interrupted • Listening</span>
                  </span>
                ) : conversationState === 'PAUSED' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-600 text-white font-bold text-xs shadow-xs">
                    <Pause className="w-3.5 h-3.5" />
                    <span>Listening Paused</span>
                  </span>
                ) : conversationState === 'STARTING' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500 text-white font-bold text-xs shadow-xs">
                    <Radio className="w-3.5 h-3.5 animate-pulse" />
                    <span>Starting Mic...</span>
                  </span>
                ) : conversationState === 'ENDING' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-700 text-white font-bold text-xs shadow-xs">
                    <span>Ending Conversation...</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-500 text-white font-bold text-xs shadow-xs">
                    <span>{conversationState}</span>
                  </span>
                )}

                <span className="text-[11px] text-emerald-950 font-semibold hidden sm:inline truncate">
                  Continuous back-and-forth
                </span>
              </div>

              {/* Accessible Elderly Buttons (Min 44x38 touch area) */}
              <div className="flex items-center gap-1.5 shrink-0">
                {/* Interrupt Button (Visible during speech playback) */}
                {(conversationState === 'RESPONDING' || isSpeaking) && (
                  <button
                    type="button"
                    onClick={interruptSpeaking}
                    title="Interrupt Aura and speak now"
                    aria-label="Interrupt Aura and speak now"
                    className="min-h-[38px] px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors active:scale-95"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Interrupt</span>
                  </button>
                )}

                {/* Pause / Resume Button */}
                {conversationState === 'PAUSED' ? (
                  <button
                    type="button"
                    onClick={resumeContinuousConversation}
                    title="Resume continuous listening"
                    aria-label="Resume continuous listening"
                    className="min-h-[38px] px-3 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors active:scale-95"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Resume</span>
                  </button>
                ) : (
                  conversationState !== 'RESPONDING' && !isSpeaking && (
                    <button
                      type="button"
                      onClick={pauseContinuousConversation}
                      title="Pause continuous listening"
                      aria-label="Pause continuous listening"
                      className="min-h-[38px] px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 text-[#24364B] border border-[#BBF7D0] font-semibold text-xs flex items-center gap-1 transition-colors active:scale-95"
                    >
                      <Pause className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Pause</span>
                    </button>
                  )
                )}

                {/* End Conversation Button */}
                <button
                  type="button"
                  onClick={() => void endContinuousConversation('User clicked End Conversation')}
                  title="End conversation (సంభాషణ ముగించు)"
                  aria-label="End continuous conversation"
                  className="min-h-[38px] px-3 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors active:scale-95"
                >
                  <PhoneOff className="w-3.5 h-3.5" />
                  <span>End / ఆపు</span>
                </button>
              </div>
            </div>

            {/* Live Heard Transcript Banner (Elderly real-time feedback) */}
            {continuousTranscript && (
              <div className="bg-white/95 border border-emerald-300 rounded-lg px-3 py-1.5 text-xs text-emerald-950 flex items-center gap-2 shadow-2xs">
                <Mic className="w-3.5 h-3.5 text-emerald-600 shrink-0 animate-pulse" />
                <span className="font-bold text-emerald-700">Heard:</span>
                <span className="italic font-medium truncate">&ldquo;{continuousTranscript}&rdquo;</span>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-[#F8FAFC] border-b border-[#DCE4EC] px-3.5 py-2 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Radio className="w-3.5 h-3.5" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-xs text-[#24364B] truncate">Continuous Bilingual Voice</span>
                <span className="text-[11px] text-[#526274] truncate">Hands-free conversation in తెలుగు &amp; English</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void startContinuousConversation()}
              title="Start hands-free continuous conversation"
              aria-label="Start continuous conversation in Telugu and English"
              className="min-h-[36px] px-3 py-1 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all active:scale-95 shrink-0"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Start Conversation</span>
            </button>
          </div>
        )}

        {/* ================================================================= */}
        {/* MESSAGE STREAM                                                    */}
        {/* ================================================================= */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#FAFBFD]">
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            const isSpeakingThis = isSpeaking && speakingMessageId === msg.id;
            const draft = msg.structuredDraft;
            const isEmergencyAlert = isEmergencyMessage(msg);

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} max-w-[90%] ${
                  isUser ? 'ml-auto' : 'mr-auto'
                }`}
              >
                {/* Sender & Timestamp */}
                <div className="flex items-center gap-2 px-1 mb-1 text-[11px] text-[#526274]">
                  <span className="font-semibold text-[#24364B]">
                    {isUser ? user.name.split(' ')[0] : 'Aura'}
                  </span>
                  <span>{msg.timestamp}</span>

                  {/* Read Aloud button for Aura messages */}
                  {!isUser && hasSpeechSynthesis && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isSpeakingThis) {
                          if (isContinuousMode) {
                            interruptSpeaking();
                          } else {
                            stopSpeaking();
                          }
                        } else {
                          speakMessage(msg.id, msg.content);
                        }
                      }}
                      title={isSpeakingThis ? 'Stop speaking / Interrupt' : 'Read aloud (English / తెలుగు)'}
                      aria-label={isSpeakingThis ? 'Stop speaking' : 'Read message aloud'}
                      className={`p-1 rounded-md transition-colors ${
                        isSpeakingThis
                          ? 'text-teal-700 bg-teal-50 animate-pulse'
                          : 'text-[#526274] hover:text-[#285F9C] hover:bg-slate-100'
                      }`}
                    >
                      {isSpeakingThis ? <Square className="w-3 h-3 fill-current" /> : <Volume2 className="w-3 h-3" />}
                    </button>
                  )}
                </div>

                {/* Message Bubble */}
                <div
                  className={`p-3.5 rounded-2xl text-sm leading-relaxed shadow-xs ${
                    isUser
                      ? 'bg-[#285F9C] text-white rounded-tr-none'
                      : isEmergencyAlert
                      ? 'bg-[#FFF5F5] text-[#24364B] border-2 border-[#A83B3B] rounded-tl-none'
                      : 'bg-white text-[#24364B] border border-[#DCE4EC] rounded-tl-none'
                  }`}
                >
                  <AuraMessageText content={msg.content} isUser={isUser} />

                  {/* Emergency Warning & Emailed Contacts Card */}
                  {isEmergencyAlert && (
                    <AuraEmergencyBanner
                      message={msg}
                      language={detectMessageLanguage(msg.content)}
                    />
                  )}

                  {/* Interactive Editable Draft Confirmation Card */}
                  {draft && (
                    <AuraDraftEditorCard
                      messageId={msg.id}
                      draft={draft}
                      language={detectMessageLanguage(msg.content)}
                      compact
                      onConfirm={confirmDraft}
                      onDiscard={cancelDraft}
                    />
                  )}
                </div>
              </div>
            );
          })}

          {/* Thinking / Processing indicator */}
          {isTyping && (
            <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-white border border-[#DCE4EC] text-xs text-[#526274] max-w-[80%] shadow-xs">
              <Bot className="w-4 h-4 text-[#285F9C] animate-bounce" />
              <span>Aura is reviewing geriatric guidelines...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* ================================================================= */}
        {/* QUICK SUGGESTIONS CAROUSEL                                        */}
        {/* ================================================================= */}
        <div className="px-3 py-2 bg-white border-t border-[#DCE4EC] flex items-center gap-2 overflow-x-auto text-xs shrink-0 select-none">
          {QUICK_PROMPTS.map((prompt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSend(prompt)}
              className="h-8 px-3 rounded-full bg-[#F2F6FA] hover:bg-[#E2ECF7] text-[#24364B] border border-[#DCE4EC] whitespace-nowrap transition-colors flex items-center gap-1 shrink-0 font-medium active:scale-95"
            >
              <Sparkles className="w-3 h-3 text-[#285F9C]" />
              <span>{prompt}</span>
            </button>
          ))}
        </div>

        {/* ================================================================= */}
        {/* VOICE SPEAKING STRIP                                              */}
        {/* ================================================================= */}
        {showVoiceSettings && (
          <div className="bg-[#F7FAFC] border-b border-[#DCE4EC] px-4 py-3 text-xs text-[#24364B] space-y-2.5 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-[#24364B]">Aura Voice &amp; Wake Word Preferences</span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white border border-[#DCE4EC] text-[#526274]">
                Mic: {micPermissionStatus}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <label className="flex items-center justify-between gap-2 bg-white px-2.5 py-2 rounded-lg border border-[#DCE4EC] cursor-pointer">
                <span className="font-semibold">Wake Word Activation (&ldquo;{wakePhrase}&rdquo;)</span>
                <input
                  type="checkbox"
                  checked={wakeWordEnabled}
                  disabled={!hasWakeWordSupport}
                  onChange={(e) => void setVoicePreferences({ wakeWordEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[#0F766E]"
                />
              </label>

              {wakeWordEnabled && (
                <div className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-[#DCE4EC]">
                  <span className="font-semibold text-[#526274]">Wake Phrase</span>
                  <select
                    value={wakePhrase}
                    onChange={(e) => void setVoicePreferences({ wakePhrase: e.target.value })}
                    className="bg-[#F2F6FA] border border-[#DCE4EC] rounded px-2 py-1 font-semibold text-[#24364B]"
                  >
                    <option value="Hey Aura">Hey Aura</option>
                    <option value="Hi Aura">Hi Aura</option>
                    <option value="Hello Aura">Hello Aura</option>
                    <option value="Aura">Aura</option>
                  </select>
                </div>
              )}

              <label className="flex items-center justify-between gap-2 bg-white px-2.5 py-2 rounded-lg border border-[#DCE4EC] cursor-pointer">
                <span className="font-semibold">Auto-Submit Speech After Pause</span>
                <input
                  type="checkbox"
                  checked={autoSubmitVoice}
                  onChange={(e) => void setVoicePreferences({ autoSubmitVoice: e.target.checked })}
                  className="w-4 h-4 accent-[#0F766E]"
                />
              </label>

              <label className="flex items-center justify-between gap-2 bg-white px-2.5 py-2 rounded-lg border border-[#DCE4EC] cursor-pointer">
                <span className="font-semibold">Auto Voice Reply (Piper / Speech)</span>
                <input
                  type="checkbox"
                  checked={voiceOutputEnabled}
                  onChange={(e) => void setVoicePreferences({ voiceOutputEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[#0F766E]"
                />
              </label>

              <div className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-[#DCE4EC]">
                <span className="font-semibold text-[#526274]">Silence Auto-Submit Delay</span>
                <select
                  value={voiceSilenceTimeoutMs}
                  onChange={(e) => void setVoicePreferences({ voiceSilenceTimeoutMs: Number(e.target.value) })}
                  className="bg-[#F2F6FA] border border-[#DCE4EC] rounded px-2 py-1 font-semibold text-[#24364B]"
                >
                  <option value={1200}>1.2s (Quick)</option>
                  <option value={1800}>1.8s (Balanced)</option>
                  <option value={2500}>2.5s (Relaxed)</option>
                </select>
              </div>
            </div>

            {wakeWordStatusDetail && (
              <p className="text-[11px] text-[#526274] leading-snug">
                Status: <strong className="text-[#24364B] capitalize">{wakeWordStatus}</strong> — {wakeWordStatusDetail} Browser wake-word listening works only while Senior Sathi is open.
              </p>
            )}

            {wakeWordStatus === 'listening' && (
              <button
                type="button"
                onClick={() => void setVoicePreferences({ wakeWordEnabled: false })}
                className="w-full py-1.5 rounded-lg bg-red-50 border border-red-200 text-red-700 font-bold hover:bg-red-100 transition-colors"
              >
                Stop Listening for Wake Word
              </button>
            )}
          </div>
        )}

        {isSpeaking && (
          <div className="bg-[#EBF2FA] px-3.5 py-2 border-t border-[#DCE4EC] flex items-center justify-between text-xs text-[#285F9C] shrink-0">
            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 animate-pulse text-[#285F9C]" />
              <span className="font-semibold">
                {isContinuousMode ? 'Aura is speaking... (You can interrupt anytime)' : 'Aura is speaking...'}
              </span>
            </div>
            <button
              type="button"
              onClick={isContinuousMode ? interruptSpeaking : stopSpeaking}
              className="min-h-[34px] px-3 rounded-lg bg-white hover:bg-red-50 text-red-600 border border-red-200 font-bold text-xs flex items-center gap-1.5 transition-colors"
            >
              <Square className="w-3 h-3 fill-current" />
              <span>{isContinuousMode ? 'Interrupt / Stop' : 'Stop Speaking'}</span>
            </button>
          </div>
        )}

        {/* ================================================================= */}
        {/* SPEECH RECORDING STRIP                                            */}
        {/* ================================================================= */}
        {isListening && (
          <div className="bg-red-50 px-3.5 py-2 border-t border-red-200 flex items-center justify-between text-xs text-red-700 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping shrink-0" />
              <Mic className="w-4 h-4 text-red-600 shrink-0" />
              <span className="font-semibold truncate">
                {isContinuousMode
                  ? 'Listening in English or తెలుగు... Speak naturally (auto-answers)'
                  : autoSubmitVoice
                  ? 'Listening... Auto-submits after pause'
                  : 'Listening in English or తెలుగు... Tap Done when finished'}
              </span>
            </div>
            <button
              type="button"
              onClick={isContinuousMode ? pauseContinuousConversation : stopListening}
              className="min-h-[34px] px-3 rounded-lg bg-white hover:bg-slate-100 text-red-700 border border-red-300 font-bold text-xs transition-colors shrink-0"
            >
              {isContinuousMode ? 'Pause' : 'Stop Listening'}
            </button>
          </div>
        )}

        {!isListening && !isTranscribing && wakeWordStatus === 'listening' && (
          <div className="bg-teal-50/70 px-3.5 py-1.5 border-t border-teal-200 flex items-center justify-between text-[11px] text-teal-800 shrink-0">
            <span className="font-semibold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-teal-600 animate-pulse" />
              Wake word active: say &ldquo;{wakePhrase}&rdquo;
            </span>
            <button
              type="button"
              onClick={stopWakeWordListener}
              className="font-bold text-teal-900 underline hover:text-red-700"
            >
              Pause
            </button>
          </div>
        )}

        {isTranscribing && !isListening && (
          <div className="bg-[#EBF2FA] px-3.5 py-2 border-t border-[#DCE4EC] flex items-center gap-2 text-xs text-[#285F9C] font-semibold shrink-0">
            <Bot className="w-4 h-4 animate-spin" />
            <span>Detecting English / తెలుగు and transcribing your voice...</span>
          </div>
        )}

        {/* ================================================================= */}
        {/* COMPOSER INPUT                                                    */}
        {/* ================================================================= */}
        <footer className="p-3 bg-white border-t border-[#DCE4EC] shrink-0">
          <div className="flex items-center gap-2">
            {/* Microphone Button */}
            {hasSpeechRecognition && (
              <button
                type="button"
                onClick={() => {
                  if (isContinuousMode) {
                    if (isSpeaking) {
                      interruptSpeaking();
                    } else if (conversationState === 'PAUSED') {
                      resumeContinuousConversation();
                    } else if (isListening) {
                      pauseContinuousConversation();
                    } else {
                      startListening();
                    }
                  } else {
                    if (isListening) {
                      stopListening();
                    } else {
                      startListening();
                    }
                  }
                }}
                disabled={isTranscribing}
                title={
                  isContinuousMode
                    ? isSpeaking
                      ? 'Interrupt Aura and speak'
                      : conversationState === 'PAUSED'
                      ? 'Resume listening'
                      : isListening
                      ? 'Pause listening'
                      : 'Speak in English or తెలుగు'
                    : isListening
                    ? 'Done speaking'
                    : 'Speak in English or తెలుగు'
                }
                aria-label={
                  isContinuousMode
                    ? 'Continuous conversation microphone control'
                    : isListening
                    ? 'Stop voice input'
                    : 'Start voice input in English or Telugu'
                }
                className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-all shadow-xs shrink-0 active:scale-95 disabled:opacity-50 ${
                  isListening
                    ? 'bg-red-500 text-white animate-pulse'
                    : isContinuousMode && conversationState === 'PAUSED'
                    ? 'bg-amber-100 text-amber-800 border border-amber-300'
                    : 'bg-[#F2F6FA] hover:bg-[#E2ECF7] text-[#526274] hover:text-[#285F9C] border border-[#DCE4EC]'
                }`}
              >
                {isListening ? (
                  <MicOff className="w-5 h-5" />
                ) : isContinuousMode && conversationState === 'PAUSED' ? (
                  <Play className="w-5 h-5" />
                ) : (
                  <Mic className="w-5 h-5" />
                )}
              </button>
            )}

            {/* Text Input */}
            <input
              ref={inputRef}
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isContinuousMode
                  ? 'Speak naturally in తెలుగు or English... (or type follow-up)'
                  : 'Type or speak in English or తెలుగు (symptoms, medicines, reports)...'
              }
              aria-label="Ask Aura health question"
              className="flex-1 min-h-[44px] px-3.5 bg-[#FAFBFD] border border-[#DCE4EC] rounded-xl text-sm text-[#24364B] placeholder:text-[#526274]/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#285F9C]/40 focus:border-[#285F9C] transition-all"
            />

            {/* Send Button */}
            <button
              type="button"
              onClick={() => handleSend()}
              disabled={!inputText.trim() || isTyping}
              title="Send message"
              aria-label="Send message to Aura"
              className="min-h-[44px] px-4 rounded-xl bg-[#285F9C] hover:bg-[#1E4B7E] disabled:opacity-40 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs shrink-0 active:scale-95"
            >
              <span className="hidden sm:inline">Send</span>
              <Send className="w-4 h-4" />
            </button>
          </div>
        </footer>
      </section>
    </>
  );
};

