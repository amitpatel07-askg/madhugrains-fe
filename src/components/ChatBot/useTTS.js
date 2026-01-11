import { useState, useRef, useCallback, useEffect } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

/**
 * Custom hook for Text-to-Speech functionality
 * Fetches audio from backend and plays it
 */
const useTTS = (options = {}) => {
  const { language = 'hi', autoPlay = false } = options;

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false);
  const [userPreference, setUserPreference] = useState(null); // null = use default, true = on, false = off
  const [error, setError] = useState(null);

  const audioRef = useRef(null);
  const audioQueueRef = useRef([]);
  const currentAudioRef = useRef(null);

  // Check if TTS is available on load
  useEffect(() => {
    checkTTSAvailability();
  }, []);

  // Initialize audio element
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.onended = handleAudioEnded;
      audioRef.current.onerror = handleAudioError;
    }

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
    };
  }, []);

  const checkTTSAvailability = async () => {
    try {
      const response = await fetch(`${API_URL}/tts/settings/public`);
      if (response.ok) {
        const data = await response.json();
        setIsEnabled(data.is_enabled && data.is_available);

        // Set user preference from localStorage or use default
        const savedPreference = localStorage.getItem('tts_user_preference');
        if (savedPreference !== null) {
          setUserPreference(savedPreference === 'true');
        } else {
          setUserPreference(data.auto_play);
        }
      }
    } catch (err) {
      console.error('Error checking TTS availability:', err);
      setIsEnabled(false);
    }
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
    currentAudioRef.current = null;

    // Play next in queue if any
    if (audioQueueRef.current.length > 0) {
      const nextAudio = audioQueueRef.current.shift();
      playAudioData(nextAudio);
    }
  };

  const handleAudioError = (e) => {
    console.error('Audio playback error:', e);
    setIsPlaying(false);
    setError('Failed to play audio');
    currentAudioRef.current = null;
  };

  const playAudioData = useCallback((audioData) => {
    if (!audioRef.current || !audioData) return;

    try {
      audioRef.current.src = audioData;
      currentAudioRef.current = audioData;
      audioRef.current.play()
        .then(() => setIsPlaying(true))
        .catch(err => {
          console.error('Playback error:', err);
          setIsPlaying(false);
        });
    } catch (err) {
      console.error('Error setting audio source:', err);
    }
  }, []);

  const synthesizeAndPlay = useCallback(async (text, lang = language) => {
    if (!isEnabled || !text?.trim()) return;

    // Check user preference
    const shouldPlay = userPreference !== null ? userPreference : autoPlay;
    if (!shouldPlay) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/tts/synthesize`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: text,
          language: lang === 'hi' ? 'hi' : 'en'
        }),
      });

      if (!response.ok) {
        throw new Error('TTS synthesis failed');
      }

      const data = await response.json();
      const audioDataUrl = `data:${data.content_type};base64,${data.audio_content}`;

      // If already playing, queue this audio
      if (isPlaying) {
        audioQueueRef.current.push(audioDataUrl);
      } else {
        playAudioData(audioDataUrl);
      }

    } catch (err) {
      console.error('TTS error:', err);
      setError('Failed to generate speech');
    } finally {
      setIsLoading(false);
    }
  }, [isEnabled, userPreference, autoPlay, language, isPlaying, playAudioData]);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    audioQueueRef.current = [];
    currentAudioRef.current = null;
    setIsPlaying(false);
  }, []);

  const toggleUserPreference = useCallback(() => {
    const newPreference = userPreference === null ? true : !userPreference;
    setUserPreference(newPreference);
    localStorage.setItem('tts_user_preference', String(newPreference));

    // Stop current audio if turning off
    if (!newPreference) {
      stopAudio();
    }
  }, [userPreference, stopAudio]);

  // Public method to manually play text
  const speak = useCallback(async (text, lang = language) => {
    if (!isEnabled || !text?.trim()) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/tts/synthesize`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: text,
          language: lang === 'hi' ? 'hi' : 'en'
        }),
      });

      if (!response.ok) {
        throw new Error('TTS synthesis failed');
      }

      const data = await response.json();
      const audioDataUrl = `data:${data.content_type};base64,${data.audio_content}`;

      // Stop any current audio and play new
      stopAudio();
      playAudioData(audioDataUrl);

    } catch (err) {
      console.error('TTS error:', err);
      setError('Failed to generate speech');
    } finally {
      setIsLoading(false);
    }
  }, [isEnabled, language, stopAudio, playAudioData]);

  return {
    isEnabled,
    isPlaying,
    isLoading,
    isTTSOn: userPreference !== null ? userPreference : autoPlay,
    error,
    synthesizeAndPlay,
    speak,
    stopAudio,
    toggleUserPreference,
    setUserPreference,
  };
};

export default useTTS;
