import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Flame,
  Leaf,
  PlusCircle,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import { useSpeech } from '../hooks/useSpeech';
import { sendChatMessage, trackEvent, placeOrder } from '../services/api';
import { VenkyAvatar } from './VenkyAvatar';

export function VoiceAssistant({
  restaurantId,
  tableId,
  languageCode,
  sessionToken,
  setSessionToken,
  onAddToCart,
  onClearCart,
  cartItems = [],
  categories = [],
  ttsEnabled = true,
  micToggleRef,
  onVoiceStateChange
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [lastUserText, setLastUserText] = useState('');
  const [lastReply, setLastReply] = useState('');
  const [typedReply, setTypedReply] = useState('');
  const [latestDishes, setLatestDishes] = useState([]);
  const [orderFlow, setOrderFlow] = useState(null); // null | { step: 'awaiting_quantity', dish } | { step: 'awaiting_confirmation' }
  const [lastSuggestedDish, setLastSuggestedDish] = useState(null);
  const [hasSpokenWelcome, setHasSpokenWelcome] = useState(false);

  const welcomeEn = "Hello! I am Venky, your personal waiter for today. It is my absolute pleasure to serve your table. What can I get started for you today? Any drinks, appetizers, or can I recommend our chef's special?";
  const welcomeHi = "नमस्ते! मैं आपकी टेबल का वेटर वेंकी हूँ। आज आपकी सेवा करने में मुझे बहुत खुशी होगी। आप क्या लेना पसंद करेंगे? क्या मैं आपके लिए कुछ खास सुझाव दूँ?";
  const welcomeTe = "నమస్కారం! నేను మీ టేబుల్ వెయిటర్ వెంకీని. ఈరోజు మీకు సేవ చేయడం నాకు చాలా ఆనందంగా ఉంది. మీరు ఏమి తీసుకోవడానికి ఇష్టపడతారు? డ్రింక్స్, స్టార్టర్స్ లేదా మా చెఫ్ స్పెషల్స్ ఏమైనా సూచించమంటారా?";
  const initialGreeting = languageCode === 'hi' ? welcomeHi : languageCode === 'te' ? welcomeTe : welcomeEn;

  // Speech Recognition & Synthesis Hook
  const {
    isListening,
    isSpeaking,
    interimText,
    speechError,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    getAudioLevel,
    getSpeechMetrics,
    hasAudioAnalyser
  } = useSpeech({
    languageCode,
    onTranscriptReady: (transcript) => {
      handleVoiceQuery(transcript);
    }
  });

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

  // Smooth writing (typewriter) animation for Venky's spoken reply
  useEffect(() => {
    if (!lastReply) {
      setTypedReply('');
      return;
    }
    setTypedReply('');
    let idx = 0;
    const step = Math.max(1, Math.ceil(lastReply.length / 90));
    const timer = setInterval(() => {
      idx += step;
      if (idx >= lastReply.length) {
        setTypedReply(lastReply);
        clearInterval(timer);
      } else {
        setTypedReply(lastReply.slice(0, idx));
      }
    }, 24);
    return () => clearInterval(timer);
  }, [lastReply]);

  // Helper to show & speak Venky's reply in sync with audio playback
  const replyAsVenky = (text, dishes = []) => {
    if (ttsEnabled) {
      setIsLoading(true);
      speak(text, languageCode, () => {
        setIsLoading(false);
        setLastReply(text);
        setLatestDishes(dishes);
      });
    } else {
      setLastReply(text);
      setLatestDishes(dishes);
    }
  };

  // Place current cart order directly from voice or chat
  const handlePlaceOrderFromChat = async () => {
    if (!cartItems || cartItems.length === 0) {
      replyAsVenky("Your cart is currently empty. Tell me or type which dishes you'd like to add, and I'll place your order right away!");
      return;
    }

    setIsLoading(true);
    try {
      const order = await placeOrder(restaurantId, {
        table_number: parseInt(tableId, 10) || 1,
        items: cartItems.map((i) => ({
          menu_item_id: i.id,
          item_name: i.name,
          quantity: i.quantity,
          unit_price: i.effective_price
        }))
      });
      onClearCart?.();
      replyAsVenky(
        `Order #${order.id} is confirmed and sent to the kitchen for Table ${order.table_number}! Total: $${order.total_amount.toFixed(2)}.`
      );
    } catch (err) {
      replyAsVenky(err.message || "I couldn't place the order right now. Please try again or tap Place Order below.");
    } finally {
      setIsLoading(false);
    }
  };

  // Build a clear order summary string from cart items
  const buildOrderSummary = (items) => {
    const lines = items.map(
      (i) => `• ${i.quantity}x ${i.name} — $${(i.effective_price * i.quantity).toFixed(2)}`
    );
    const total = items.reduce((sum, i) => sum + i.effective_price * i.quantity, 0);
    return `Here's your order summary for Table ${tableId || '1'}:\n${lines.join('\n')}\nTotal: $${total.toFixed(2)}\n\nEverything look good? Say "all ok" or "yes" to place your order!`;
  };

  // Compute next cart state after adding dish qty (for instant summary before React re-render)
  const getUpdatedCart = (additions) => {
    const map = new Map(cartItems.map((i) => [i.id, { ...i }]));
    for (const { item, qty } of additions) {
      const existing = map.get(item.id);
      if (existing) {
        existing.quantity += qty;
      } else {
        map.set(item.id, { ...item, quantity: qty });
      }
    }
    return Array.from(map.values());
  };

  // Parse quantity from user reply like "2", "two", "2 plates"
  const parseQuantity = (text) => {
    const wordNums = {
      one: 1, two: 2, three: 3, four: 4, five: 5,
      six: 6, seven: 7, eight: 8, nine: 9, ten: 10
    };
    const match = text.toLowerCase().match(/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\b/);
    if (!match) return null;
    const raw = match[1];
    const num = wordNums[raw] || parseInt(raw, 10);
    return num > 0 ? Math.min(20, num) : null;
  };

  // Match menu items when user says/types "add <dish>" or "order <dish>"
  const matchMenuItemsToOrder = (text) => {
    const allItems = categories.flatMap((c) => c.items || []);
    if (!allItems.length) return [];

    const lower = text.toLowerCase();
    const wordNums = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
    const sorted = [...allItems].sort((a, b) => b.name.length - a.name.length);
    const matched = [];
    let remaining = lower;

    for (const item of sorted) {
      const itemLower = item.name.toLowerCase();
      const idx = remaining.indexOf(itemLower);
      if (idx !== -1) {
        const prefix = remaining.slice(Math.max(0, idx - 12), idx);
        const qtyMatch = prefix.match(/(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*(?:x\s*)?$/i);
        const rawQty = qtyMatch ? qtyMatch[1].toLowerCase() : null;
        const qty = rawQty ? (wordNums[rawQty] || Math.min(20, Math.max(1, parseInt(rawQty, 10) || 1))) : null;
        matched.push({ item, qty, hasExplicitQty: Boolean(qty) });
        remaining = remaining.slice(0, idx) + ' '.repeat(itemLower.length) + remaining.slice(idx + itemLower.length);
      }
    }
    return matched;
  };

  // Process diner's voice conversation
  const handleVoiceQuery = async (queryText) => {
    const trimmed = queryText?.trim();
    if (!trimmed || isLoading) return;

    setLastUserText(trimmed);

    trackEvent({
      restaurantId,
      tableId,
      eventType: 'voice_interaction',
      eventData: { query: trimmed, waiter: 'Venky' }
    });

    const cleanLower = trimmed.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();

    // STEP A: If Venky is waiting for quantity of a confirmed dish
    if (orderFlow?.step === 'awaiting_quantity' && orderFlow.dish) {
      if (/^(no|nope|cancel|nevermind|never mind)$/i.test(cleanLower)) {
        setOrderFlow(null);
        replyAsVenky("No problem, friend! Tell me what else you'd like to check out.");
        return;
      }

      const qty = parseQuantity(trimmed);
      if (qty) {
        const dish = orderFlow.dish;
        for (let q = 0; q < qty; q++) {
          onAddToCart?.(dish);
        }
        const updatedCart = getUpdatedCart([{ item: dish, qty }]);
        setOrderFlow({ step: 'awaiting_confirmation' });
        replyAsVenky(`Got it! Added ${qty}x ${dish.name}.\n\n${buildOrderSummary(updatedCart)}`);
        return;
      }

      replyAsVenky(`How many of ${orderFlow.dish.name} would you like? Just say or type a number like 1, 2, or 3!`);
      return;
    }

    // STEP B: If Venky showed the order summary and is waiting for "all ok" / "yes"
    if (orderFlow?.step === 'awaiting_confirmation') {
      const isAllOk = /\b(all ok|all okay|ok|okay|yes|yep|yeah|sure|confirm|done|go ahead|looks good|fine|place it|place order|good)\b/i.test(cleanLower);
      if (isAllOk && !/\b(no|not|add|more|change|remove)\b/i.test(cleanLower)) {
        setOrderFlow(null);
        await handlePlaceOrderFromChat();
        return;
      }
      setOrderFlow(null);
    }

    // 1. Place / confirm order intent via voice or chat -> show summary first (unless user explicitly says "all ok")
    const wantsToPlaceOrder = /\b(place|confirm|submit|send|complete|finish)\b.*\b(order|cart)\b|\b(place order|order now|checkout)\b/i.test(trimmed);
    if (wantsToPlaceOrder) {
      if (!cartItems || cartItems.length === 0) {
        replyAsVenky("Your cart is currently empty, friend! Tell me which dish you'd like to order first.");
        return;
      }
      setOrderFlow({ step: 'awaiting_confirmation' });
      replyAsVenky(buildOrderSummary(cartItems));
      return;
    }

    // 2. Confirming the last suggested dish (e.g. user says "yes", "ok", "add it", "confirm")
    const isConfirmingSuggested = /^(yes|yep|yeah|ok|okay|sure|add it|add this|confirm|take it|i want it|please add)$/i.test(cleanLower);
    if (isConfirmingSuggested && lastSuggestedDish && onAddToCart) {
      const dish = lastSuggestedDish;
      setOrderFlow({ step: 'awaiting_quantity', dish });
      replyAsVenky(`Awesome choice! How many of ${dish.name} ($${dish.effective_price.toFixed(2)}) would you like?`);
      return;
    }

    // 3. Add / order specific dish intent via voice or chat
    const wantsToAddDish = /\b(add|order|get|want|give me|i'll have|i would like|bring|confirm)\b/i.test(trimmed);
    if (wantsToAddDish && onAddToCart) {
      const matchedItems = matchMenuItemsToOrder(trimmed);
      if (matchedItems.length > 0) {
        // If single dish matched without explicit quantity -> ask quantity first!
        if (matchedItems.length === 1 && !matchedItems[0].hasExplicitQty) {
          const dish = matchedItems[0].item;
          setOrderFlow({ step: 'awaiting_quantity', dish });
          replyAsVenky(`Great pick! How many of ${dish.name} ($${dish.effective_price.toFixed(2)}) would you like?`);
          return;
        }

        // Explicit quantities provided -> add all and show order summary for "all ok" confirmation
        const additions = matchedItems.map(({ item, qty }) => ({ item, qty: qty || 1 }));
        additions.forEach(({ item, qty }) => {
          for (let q = 0; q < qty; q++) {
            onAddToCart(item);
          }
        });
        const updatedCart = getUpdatedCart(additions);
        const addedText = additions.map(({ item, qty }) => `${qty}x ${item.name}`).join(', ');
        setOrderFlow({ step: 'awaiting_confirmation' });
        replyAsVenky(`Added ${addedText}!\n\n${buildOrderSummary(updatedCart)}`);
        return;
      }
    }

    setIsLoading(true);
    try {
      const data = await sendChatMessage({
        restaurantId,
        tableId,
        sessionToken,
        message: trimmed,
        languageCode
      });

      if (data.session_token) {
        setSessionToken(data.session_token);
      }

      if (data.recommended_dishes && data.recommended_dishes.length > 0) {
        setLastSuggestedDish(data.recommended_dishes[0]);
      } else {
        setLastSuggestedDish(null);
      }

      if (data.response_text) {
        if (ttsEnabled && data.speech_text) {
          speak(data.speech_text, languageCode, () => {
            setIsLoading(false);
            setLastReply(data.response_text);
            setLatestDishes(data.recommended_dishes || []);
          });
          return;
        }
        setLastReply(data.response_text);
        setLatestDishes(data.recommended_dishes || []);
      }
      setIsLoading(false);
    } catch (err) {
      console.error('Waiter Venky Voice Error:', err);
      setIsLoading(false);
      replyAsVenky("Hey friend, I couldn't reach the kitchen server right now. Please try again in a moment!");
    }
  };

  // Toggle voice listening / stop speaking
  const handleMicToggle = () => {
    if (isSpeaking) {
      stopSpeaking();
      return;
    }

    if (isListening) {
      stopListening();
      return;
    }

    setHasSpokenWelcome(true);
    startListening();
  };

  // Expose mic toggle & voice state to the bottom navigation bar
  useEffect(() => {
    if (micToggleRef) {
      micToggleRef.current = handleMicToggle;
    }
  });

  useEffect(() => {
    onVoiceStateChange?.({ isListening, isSpeaking });
  }, [isListening, isSpeaking, onVoiceStateChange]);

  return (
    <div className="flex-1 flex flex-col justify-between py-1 text-white relative h-full min-h-0">

      {/* HERO VOICE STAGE: Warm Bistro Spotlight + 3D Waiter Venky */}
      <div className="flex-1 flex flex-col items-center justify-center text-center select-none relative px-1">

        {/* Soft Ambient Bistro Spotlight Glow behind Venky */}
        <div className="relative flex items-center justify-center">
          <div
            className={`absolute w-56 h-56 rounded-full blur-3xl transition-all duration-700 pointer-events-none ${isListening
              ? 'bg-emerald-500/25 scale-110'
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
            hasAudioAnalyser={hasAudioAnalyser}
            onClick={handleMicToggle}
          />
        </div>

        {/* Clean Welcome Tag (shown before voice conversation starts) */}
        {!lastReply && !lastUserText && !isListening && !isLoading && !speechError && (
          <div className="mt-1 mb-2 flex flex-col items-center gap-1 px-2 py-1">
            <div className="inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
              <span className="text-base sm:text-lg font-black tracking-wide text-amber-200 drop-shadow-sm">
                Welcome to Bawarchi Indian Cuisine
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Tap the Venky mic below to talk &amp; place your order
            </p>
          </div>
        )}

        {/* What the guest is saying / just said (directly on background, no card) */}
        {(isListening || lastUserText) && (
          <div className="w-full max-w-[340px] mt-1 px-2 text-center animate-fadeIn">
            {isListening ? (
              <p className="text-xs sm:text-sm text-emerald-300 italic inline-flex items-center justify-center gap-2 drop-shadow-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
                <span>{interimText ? `"${interimText}..."` : 'Listening... speak now'}</span>
              </p>
            ) : (
              <p className="text-xs sm:text-sm text-amber-200/90 font-medium drop-shadow-sm">
                <span className="text-amber-400 font-bold">You: </span>"{lastUserText}"
              </p>
            )}
          </div>
        )}

        {/* Mic Error Hint (if mic blocked or no speech heard) */}
        {speechError && !isListening && (
          <p className="w-full max-w-[340px] mt-1 px-2 text-[11px] text-rose-300 text-center animate-fadeIn">
            {speechError}
          </p>
        )}

        {/* Venky's Live Status / Typewriter Reply (directly on background, no card) */}
        {(isLoading || lastReply) && (
          <div className="w-full max-w-[350px] mt-1.5 px-2 text-center">
            <p className="text-xs sm:text-sm text-slate-100 leading-relaxed whitespace-pre-line max-h-28 overflow-y-auto no-scrollbar drop-shadow-sm">
              {isLoading ? (
                <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold animate-pulse">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Venky is thinking...</span>
                </span>
              ) : (
                <>
                  <span>{typedReply}</span>
                  {typedReply.length < lastReply.length && (
                    <span className="inline-block w-0.5 h-3.5 bg-amber-400 ml-0.5 align-middle animate-pulse" />
                  )}
                </>
              )}
            </p>
          </div>
        )}

      </div>

      {/* SUGGESTED DISHES: Appear when Venky recommends items */}
      {latestDishes.length > 0 && (
        <div className="mb-3 shrink-0 bg-white/8 border border-amber-400/20 rounded-2xl p-2.5 shadow-xl max-h-[180px] overflow-y-auto no-scrollbar backdrop-blur-xl">
          <div className="flex items-center justify-between text-[11px] font-black text-amber-400 mb-1.5 px-1">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-orange-400" />
              Suggested Dishes
            </span>
            <span className="text-[10px] text-emerald-400 font-bold">Available Now</span>
          </div>

          <div className="space-y-1.5">
            {latestDishes.map((dish) => {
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
                      : 'bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white shadow-sm'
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
