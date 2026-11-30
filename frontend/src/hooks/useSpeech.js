import { useState, useEffect, useRef, useCallback } from 'react';
import { getNeuralTtsUrl } from '../services/api';

export function useSpeech({ onTranscriptReady, languageCode = 'en' }) {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [interimText, setInterimText] = useState('');
  const [speechError, setSpeechError] = useState('');

  const recognitionRef = useRef(null);
  const audioRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const dataArrayRef = useRef(null);
  const timeDataRef = useRef(null);
  const onTranscriptReadyRef = useRef(onTranscriptReady);
  const latestTranscriptRef = useRef('');
  const submittedRef = useRef(false);

  onTranscriptReadyRef.current = onTranscriptReady;

  // Initialize SpeechRecognition (only re-init when languageCode changes)
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;

    // Set recognition language (Indian English, Hindi, Telugu)
    const langMap = {
      en: 'en-IN',
      hi: 'hi-IN',
      te: 'te-IN',
    };
    recognition.lang = langMap[languageCode] || 'en-IN';

    recognition.onstart = () => {
      setIsListening(true);
      setInterimText('');
      setSpeechError('');
      latestTranscriptRef.current = '';
      submittedRef.current = false;
    };

    recognition.onresult = (event) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = 0; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }

      const combined = (finalTranscript || interimTranscript).trim();
      latestTranscriptRef.current = combined;
      setInterimText(combined);

      if (finalTranscript.trim() && !submittedRef.current) {
        submittedRef.current = true;
        setIsListening(false);
        setInterimText('');
        latestTranscriptRef.current = '';
        onTranscriptReadyRef.current?.(finalTranscript.trim());
      }
    };

    recognition.onerror = (event) => {
      console.warn('Speech recognition error:', event.error);
      setIsListening(false);
      setInterimText('');
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setSpeechError('Microphone permission blocked. Please allow mic access in your browser.');
      } else if (event.error === 'no-speech') {
        setSpeechError("Didn't catch any voice. Tap the mic and speak clearly.");
      } else if (event.error !== 'aborted') {
        setSpeechError(`Mic error (${event.error}). Please try again.`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      // If user stopped or recognition ended with an unsubmitted interim transcript, submit it
      const pending = latestTranscriptRef.current.trim();
      if (pending && !submittedRef.current) {
        submittedRef.current = true;
        setInterimText('');
        latestTranscriptRef.current = '';
        onTranscriptReadyRef.current?.(pending);
      }
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [languageCode]);

  // Stop any active spoken audio
  const stopSpeaking = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  // Fallback to browser SpeechSynthesis if offline
  const speakFallback = useCallback((text, langCode, onStartCallback) => {
    if (!window.speechSynthesis || !text) {
      onStartCallback?.();
      return;
    }
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const langMap = { en: 'en-IN', hi: 'hi-IN', te: 'te-IN' };
    utterance.lang = langMap[langCode] || 'en-IN';
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onstart = () => {
      setIsSpeaking(true);
      onStartCallback?.();
    };
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => {
      setIsSpeaking(false);
      onStartCallback?.();
    };

    window.speechSynthesis.speak(utterance);
  }, []);

  // Read real-time speech RMS amplitude (0.0 to 1.0) for tight syllable-level lip-sync
  const getAudioLevel = useCallback(() => {
    if (!analyserRef.current || !timeDataRef.current) return 0;
    analyserRef.current.getByteTimeDomainData(timeDataRef.current);
    const samples = timeDataRef.current;
    let sumSq = 0;
    for (let i = 0; i < samples.length; i++) {
      const norm = (samples[i] - 128) / 128;
      sumSq += norm * norm;
    }
    const rms = Math.sqrt(sumSq / samples.length);
    if (rms < 0.01) return 0; // Silence / pause between words -> close mouth
    const normalized = Math.min(1, (rms - 0.01) / 0.14);
    return Math.pow(normalized, 0.8);
  }, []);

  // Read vocal formant metrics { open, spread } for natural vowel/consonant lip shapes
  const getSpeechMetrics = useCallback(() => {
    const open = getAudioLevel();
    if (!analyserRef.current || !dataArrayRef.current || open === 0) {
      return { open: 0, spread: 0 };
    }
    analyserRef.current.getByteFrequencyData(dataArrayRef.current);
    const bins = dataArrayRef.current;
    let highSum = 0;
    const lowEnd = Math.min(8, bins.length);
    const highEnd = Math.min(28, bins.length);
    for (let i = lowEnd; i < highEnd; i++) highSum += bins[i];
    const spread = Math.min(1, Math.max(0, (highSum / Math.max(1, highEnd - lowEnd) - 10) / 85));
    return { open, spread };
  }, [getAudioLevel]);

  const hasAudioAnalyser = useCallback(() => Boolean(analyserRef.current), []);

  // Main speaking function: Streams Edge-TTS Neural Voice (Microsoft Azure Neural)
  const speak = useCallback((text, langCode = languageCode, onStartCallback) => {
    if (!text || !text.trim()) {
      onStartCallback?.();
      return;
    }

    // Stop ongoing speech
    stopSpeaking();

    let started = false;
    const notifyStart = () => {
      if (!started) {
        started = true;
        onStartCallback?.();
      }
    };

    try {
      const url = getNeuralTtsUrl(text.trim(), langCode);
      const audio = new Audio();
      audio.crossOrigin = 'anonymous';
      audio.preload = 'auto';
      audio.src = url;
      audioRef.current = audio;

      // Connect Web Audio API AnalyserNode for real-time lip sync
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          if (!audioCtxRef.current) {
            audioCtxRef.current = new AudioCtx();
          }
          if (audioCtxRef.current.state === 'suspended') {
            audioCtxRef.current.resume().catch(() => {});
          }
          const source = audioCtxRef.current.createMediaElementSource(audio);
          const analyser = audioCtxRef.current.createAnalyser();
          analyser.fftSize = 128;
          analyser.smoothingTimeConstant = 0.2;
          source.connect(analyser);
          analyser.connect(audioCtxRef.current.destination);
          analyserRef.current = analyser;
          dataArrayRef.current = new Uint8Array(analyser.frequencyBinCount);
          timeDataRef.current = new Uint8Array(analyser.fftSize);
        }
      } catch (ctxErr) {
        console.warn('Web Audio analyser setup skipped:', ctxErr);
        analyserRef.current = null;
      }

      audio.onplaying = () => {
        setIsSpeaking(true);
        notifyStart();
      };
      audio.onended = () => {
        setIsSpeaking(false);
        audioRef.current = null;
        analyserRef.current = null;
      };
      audio.onerror = (e) => {
        console.warn('Neural TTS stream error, falling back to browser voice:', e);
        setIsSpeaking(false);
        audioRef.current = null;
        analyserRef.current = null;
        speakFallback(text, langCode, notifyStart);
      };

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.warn('Audio play restricted by browser policy, using fallback:', err);
          analyserRef.current = null;
          speakFallback(text, langCode, notifyStart);
        });
      }
    } catch (err) {
      console.warn('Audio initialization error:', err);
      speakFallback(text, langCode, notifyStart);
    }
  }, [languageCode, stopSpeaking, speakFallback]);

  // Start listening function
  const startListening = useCallback(() => {
    if (!recognitionRef.current) {
      alert('Speech recognition is not supported in this browser. You can type your request directly!');
      return;
    }
    // Stop ongoing TTS before listening
    stopSpeaking();

    try {
      recognitionRef.current.start();
    } catch (e) {
      console.warn('Recognition start issue:', e);
    }
  }, [stopSpeaking]);

  // Stop listening function
  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
  }, []);

  return {
    isListening,
    isSpeaking,
    speechSupported,
    interimText,
    speechError,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    getAudioLevel,
    getSpeechMetrics,
    hasAudioAnalyser,
  };
}

export default useSpeech;
