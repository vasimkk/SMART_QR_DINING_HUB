import React, { useState, useEffect } from 'react';
import {
  Volume2,
  VolumeX,
  Sparkles,
  Flame,
  Leaf,
  PlusCircle,
  CheckCircle2,
  Bot,
  NotebookPen,
  PenLine,
  MoreVertical,
  RotateCcw,
  Mic,
  Send,
  Loader2
} from 'lucide-react';
import { useSpeech } from '../hooks/useSpeech';
import { sendChatMessage, trackEvent, getOllamaStatus } from '../services/api';
import { VenkyAvatar } from './VenkyAvatar';

export function VoiceAssistant({
  restaurantId,
  tableId,
  languageCode,
  sessionToken,
  setSessionToken,
  onAddToCart,
  cartItems,
  ttsEnabled = true
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [recommendedDishes, setRecommendedDishes] = useState([]);
  const [lastReply, setLastReply] = useState('');
  const [textInput, setTextInput] = useState('');
  const [ollamaInfo, setOllamaInfo] = useState({ online: false, target_model: 'qwen2.5:3b', model_available: false });
  const [hasSpokenWelcome, setHasSpokenWelcome] = useState(false);

  const welcomeEn = "Hello! I am Venky, your personal waiter for today. It is my absolute pleasure to serve your table. What can I get started for you today? Any drinks, appetizers, or can I recommend our chef's special?";
  const welcomeHi = "नमस्ते! मैं आपकी टेबल का वेटर वेंकी हूँ। आज आपकी सेवा करने में मुझे बहुत खुशी होगी। आप क्या लेना पसंद करेंगे? क्या मैं आपके लिए कुछ खास सुझाव दूँ?";
  const initialGreeting = languageCode === 'hi' ? welcomeHi : welcomeEn;

  // Speech Recognition & Synthesis Hook
  const {
    isListening,
    isSpeaking,
    interimText,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    getAudioLevel,
    getSpeechMetrics
  } = useSpeech({
    languageCode,
    onTranscriptReady: (transcript) => {
      handleVoiceQuery(transcript);
    }
  });

  // Check Ollama Local AI Status
  useEffect(() => {
    async function checkOllama() {
      const status = await getOllamaStatus();
      setOllamaInfo(status);
    }
    checkOllama();
    const interval = setInterval(checkOllama, 8000);
    return () => clearInterval(interval);
  }, []);

  // Stop audio immediately if muted from the bottom More menu
  useEffect(() => {
    if (!ttsEnabled && isSpeaking) {
      stopSpeaking();
    }
  }, [ttsEnabled, isSpeaking, stopSpeaking]);

  // Speak Venky's welcome greeting on arrival
  useEffect(() => {
    const timer = setTimeout(() => {
      if (ttsEnabled && !hasSpokenWelcome) {
        speak(initialGreeting, languageCode);
        setHasSpokenWelcome(true);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [languageCode, ttsEnabled]);

  // Process diner's voice conversation
  const handleVoiceQuery = async (queryText) => {
    if (!queryText || !queryText.trim() || isLoading) return;

    setIsLoading(true);

    trackEvent({
      restaurantId,
      tableId,
      eventType: 'voice_interaction',
      eventData: { query: queryText, waiter: 'Venky' }
    });

    try {
      const data = await sendChatMessage({
        restaurantId,
        tableId,
        sessionToken,
        message: queryText,
        languageCode
      });

      if (data.session_token) {
        setSessionToken(data.session_token);
      }

      if (data.recommended_dishes && data.recommended_dishes.length > 0) {
        setRecommendedDishes(data.recommended_dishes);
      }

      if (data.response_text) {
        setLastReply(data.response_text);
      }

      // Venky speaks response aloud
      if (ttsEnabled && data.speech_text) {
        speak(data.speech_text, languageCode);
      }
    } catch (err) {
      console.error('Waiter Venky Voice Error:', err);
      if (ttsEnabled) {
        speak("Pardon me, I couldn't hear that clearly. Please tap and tell me your preference again.", languageCode);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Center Orb click handler
  const handleOrbClick = () => {
    if (isSpeaking) {
      stopSpeaking();
      return;
    }

    if (isListening) {
      stopListening();
      return;
    }

    if (!hasSpokenWelcome) {
      setHasSpokenWelcome(true);
      speak(initialGreeting, languageCode);
      return;
    }

    startListening();
  };

  const handleTextSubmit = (e) => {
    e.preventDefault();
    if (!textInput.trim() || isLoading) return;
    const query = textInput.trim();
    setTextInput('');
    handleVoiceQuery(query);
  };

  return (
    <div className="flex-1 flex flex-col justify-between py-1 text-white relative h-full">

      {/* HERO VOICE STAGE: Warm Bistro Spotlight + 3D Waiter Venky */}
      <div className="flex-1 flex flex-col items-center justify-center text-center select-none relative px-1">

        {/* Soft Ambient Bistro Spotlight Glow behind Venky */}
        <div className="relative flex items-center justify-center">
          <div
            className={`absolute w-56 h-56 rounded-full blur-3xl transition-all duration-700 pointer-events-none ${isListening
              ? 'bg-emerald-500/20 scale-110'
              : isSpeaking
                ? 'bg-amber-500/25 scale-115'
                : 'bg-orange-500/15 scale-100'
              }`}
          />
          <VenkyAvatar
            size="lg"
            isListening={isListening}
            isSpeaking={isSpeaking}
            getAudioLevel={getAudioLevel}
            getSpeechMetrics={getSpeechMetrics}
            onClick={handleOrbClick}
          />
        </div>

        {/* Clean Big Welcome Tag (No rounded pill box/bg, crisp visible text) */}
        <div className="mt-1 mb-2 inline-flex items-center gap-2 px-2 py-1">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
          <span className="text-base sm:text-lg font-black tracking-wide text-amber-200 drop-shadow-sm">
            Welcome to Bawarchi Indian Cuisine
          </span>
        </div>

        {/* Compact live status / reply only during active conversation */}
        {(isLoading || (isListening && interimText) || lastReply) && (
          <div className="w-full max-w-[330px] mt-1 px-3.5 py-2 rounded-2xl bg-white/8 backdrop-blur-xl border border-white/15 text-center">
            <p className="text-xs text-slate-100 leading-relaxed line-clamp-2">
              {isLoading ? (
                <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Checking today's kitchen menu...</span>
                </span>
              ) : isListening && interimText ? (
                <span className="italic text-amber-200">"{interimText}..."</span>
              ) : (
                lastReply
              )}
            </p>
          </div>
        )}

      </div>

      {/* DYNAMIC DISH RECOMMENDATIONS: Appear seamlessly when Venky suggests items */}
      {recommendedDishes.length > 0 && (
        <div className="mb-2 bg-white/8 border border-amber-400/20 rounded-2xl p-2.5 shadow-xl max-h-[195px] overflow-y-auto no-scrollbar backdrop-blur-xl">
          <div className="flex items-center justify-between text-[11px] font-black text-amber-400 mb-1.5 px-1">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-orange-400" />
              Recommended For Your Table
            </span>
            <span className="text-[10px] text-emerald-400 font-bold">Available Now</span>
          </div>

          <div className="space-y-1.5">
            {recommendedDishes.map((dish) => {
              const inCart = cartItems?.find((item) => item.id === dish.id);
              return (
                <div
                  key={dish.id}
                  className="p-2 bg-white/5 rounded-xl border border-white/10 flex items-center justify-between gap-2.5 hover:border-amber-400/40 transition"
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    {dish.image_url && (
                      <img
                        src={dish.image_url}
                        alt={dish.name}
                        className="w-11 h-11 rounded-lg object-cover shrink-0 border border-white/15"
                      />
                    )}
                    <div className="min-w-0">
                      <h4 className="font-bold text-white text-xs truncate">{dish.name}</h4>
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-300 mt-0.5">
                        <span className="font-black text-amber-400">${dish.effective_price.toFixed(2)}</span>
                        {dish.is_vegetarian && (
                          <span className="text-emerald-400 flex items-center gap-0.5"><Leaf className="w-2.5 h-2.5" /> Veg</span>
                        )}
                        {dish.is_spicy && (
                          <span className="text-rose-400 flex items-center gap-0.5"><Flame className="w-2.5 h-2.5" /> Spicy</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => onAddToCart && onAddToCart(dish)}
                    className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold shrink-0 transition flex items-center space-x-1 ${inCart
                      ? 'bg-emerald-600 text-white'
                      : 'bg-linear-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white shadow-sm'
                      }`}
                  >
                    {inCart ? (
                      <>
                        <CheckCircle2 className="w-3 h-3" />
                        <span>({inCart.quantity})</span>
                      </>
                    ) : (
                      <>
                        <PlusCircle className="w-3 h-3" />
                        <span>Add</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
}

export default VoiceAssistant;
