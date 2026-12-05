import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ArrowLeft, X, Send, Loader, Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import ChatMessage from './ChatMessage';
import LeadCaptureForm from './LeadCaptureForm';
import useSpeechRecognition from './useSpeechRecognition';
import useTTS from './useTTS';
import logoImage from '../../assets/images/chatbot-logo.png';
import './ChatBot.css';

import { API_URL, whatsappLink } from '../../lib/api';

const ChatBot = () => {
  const { language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [leadCaptured, setLeadCaptured] = useState(false);
  const [userMessageCount, setUserMessageCount] = useState(0);
  const [leadFormRequired, setLeadFormRequired] = useState(false);
  const [currentPlayingIndex, setCurrentPlayingIndex] = useState(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // TTS hook for text-to-speech
  const {
    isEnabled: isTTSEnabled,
    isPlaying: isTTSPlaying,
    isLoading: isTTSLoading,
    isTTSOn,
    speak,
    stopAudio,
    toggleUserPreference: toggleTTS,
    synthesizeAndPlay,
  } = useTTS({ language, autoPlay: false });

  // Speech recognition hook
  const handleVoiceResult = useCallback((transcript) => {
    if (transcript.trim()) {
      setInputValue(transcript);
      // Auto-send after voice input completes
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
        }
      }, 100);
    }
  }, []);

  const handleVoiceError = useCallback((error) => {
    console.error('Voice error:', error);
  }, []);

  const {
    isListening,
    isSupported: isVoiceSupported,
    interimTranscript,
    error: voiceError,
    toggleListening,
    cancelListening,
  } = useSpeechRecognition({
    language: language === 'hi' ? 'hi-IN' : 'en-IN',
    onResult: handleVoiceResult,
    onError: handleVoiceError,
  });

  // Restore session from sessionStorage on mount
  useEffect(() => {
    const savedSession = sessionStorage.getItem('chatSessionId');
    const savedLeadCaptured = sessionStorage.getItem('chatLeadCaptured');
    const savedMessageCount = sessionStorage.getItem('chatUserMessageCount');

    if (savedSession) {
      setSessionId(savedSession);
      loadChatHistory(savedSession);
    }

    if (savedLeadCaptured === 'true') {
      setLeadCaptured(true);
    }

    if (savedMessageCount) {
      setUserMessageCount(parseInt(savedMessageCount, 10));
    }
  }, []);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen && inputRef.current && !leadFormRequired) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen, leadFormRequired]);

  // Check if lead form should be shown (after 2 user messages)
  useEffect(() => {
    if (userMessageCount >= 2 && !leadCaptured && !leadFormRequired) {
      setLeadFormRequired(true);
      setShowLeadForm(true);
    }
  }, [userMessageCount, leadCaptured, leadFormRequired]);

  // Update input with interim transcript while speaking
  useEffect(() => {
    if (isListening && interimTranscript) {
      setInputValue(interimTranscript);
    }
  }, [isListening, interimTranscript]);

  // Cancel listening when chat closes
  useEffect(() => {
    if (!isOpen && isListening) {
      cancelListening();
    }
  }, [isOpen, isListening, cancelListening]);

  // Load chat history for session restoration
  const loadChatHistory = async (sid) => {
    try {
      const response = await fetch(`${API_URL}/chat/history/${sid}`);
      if (response.ok) {
        const history = await response.json();
        if (history.length > 0) {
          setMessages(history.map(msg => ({
            role: msg.role,
            content: msg.content
          })));
          // Count user messages from history
          const userMsgCount = history.filter(msg => msg.role === 'user').length;
          setUserMessageCount(userMsgCount);
        }
      }
    } catch (error) {
      console.error('Error loading chat history:', error);
    }
  };

  // Send message to chatbot API
  const sendMessage = async (messageText = null) => {
    const textToSend = messageText || inputValue;
    if (!textToSend.trim() || isLoading) return;

    // Block sending if lead form is required but not filled
    if (leadFormRequired && !leadCaptured) {
      setShowLeadForm(true);
      return;
    }

    // Stop listening if active
    if (isListening) {
      cancelListening();
    }

    const userMessage = { role: 'user', content: textToSend };
    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    // Increment user message count
    const newCount = userMessageCount + 1;
    setUserMessageCount(newCount);
    sessionStorage.setItem('chatUserMessageCount', newCount.toString());

    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: textToSend,
          session_id: sessionId,
          source_page: window.location.pathname,
          language
        })
      });

      const data = await response.json();

      // Save session ID for persistence
      if (!sessionId && data.session_id) {
        setSessionId(data.session_id);
        sessionStorage.setItem('chatSessionId', data.session_id);
      }

      // Add assistant response
      const assistantContent = data.message.content;
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: assistantContent
      }]);

      // Auto-play TTS if enabled
      if (isTTSOn && isTTSEnabled) {
        synthesizeAndPlay(assistantContent, language);
      }

    } catch (error) {
      console.error('Error sending message:', error);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: language === 'hi'
          ? 'कुछ गड़बड़ हो गई। कृपया +91 7489254540 पर कॉल करें।'
          : 'Something went wrong. Please call us at +91 7489254540.'
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle lead form submission
  const handleLeadSubmit = async (leadData) => {
    const sent = async () => {
      try {
        const response = await fetch(`${API_URL}/chat/lead`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ session_id: sessionId, ...leadData })
        });
        if (response.ok) return true;
        const data = await response.json().catch(() => ({}));
        if (response.status === 400) return data.detail || 'Please check your details.';
      } catch (error) {
        console.error('Error capturing lead:', error);
      }
      return false;
    };

    const result = await sent();
    if (typeof result === 'string') {
      // The server says something is wrong with the details (e.g. the phone number): show it and keep the form open.
      setMessages(prev => [...prev, { role: 'assistant', content: result }]);
      return;
    }

    setLeadCaptured(true);
    setShowLeadForm(false);
    setLeadFormRequired(false);
    sessionStorage.setItem('chatLeadCaptured', 'true');

    const thankYouMessage = result
      ? (language === 'hi'
        ? `धन्यवाद ${leadData.name} जी! हमारी टीम जल्द ही आपसे संपर्क करेगी।`
        : `Thank you ${leadData.name}! Our team will contact you shortly.`)
      // Couldn't reach the server: don't block the chat, and give a WhatsApp link with the details filled in.
      : (language === 'hi'
        ? `धन्यवाद ${leadData.name} जी! अभी हमारा सर्वर जवाब नहीं दे रहा। कृपया WhatsApp पर एक मैसेज भेज दीजिए: ${whatsappLink(`Hi Madhu Grains, I'm ${leadData.name} (${leadData.phone}). ${leadData.interest || ''}`)}`
        : `Thank you ${leadData.name}! Our server isn't responding right now. Please send us a quick WhatsApp message: ${whatsappLink(`Hi Madhu Grains, I'm ${leadData.name} (${leadData.phone}). ${leadData.interest || ''}`)}`);

    setMessages(prev => [...prev, { role: 'assistant', content: thankYouMessage }]);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  // Handle Enter key press
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Handle voice button click
  const handleVoiceClick = () => {
    if (leadFormRequired && !leadCaptured) {
      setShowLeadForm(true);
      return;
    }
    toggleListening();
  };

  // Handle back button (close chat on mobile)
  const handleBack = () => {
    if (isListening) {
      cancelListening();
    }
    if (isTTSPlaying) {
      stopAudio();
    }
    setIsOpen(false);
  };

  // Handle speaking a specific message
  const handleSpeakMessage = useCallback((content, index) => {
    if (isTTSPlaying && currentPlayingIndex === index) {
      // Stop if already playing this message
      stopAudio();
      setCurrentPlayingIndex(null);
    } else {
      // Stop any current playback and play new message
      stopAudio();
      setCurrentPlayingIndex(index);
      speak(content, language);
    }
  }, [isTTSPlaying, currentPlayingIndex, stopAudio, speak, language]);

  // Reset playing index when audio stops
  useEffect(() => {
    if (!isTTSPlaying) {
      setCurrentPlayingIndex(null);
    }
  }, [isTTSPlaying]);

  // Stop TTS when chat closes
  useEffect(() => {
    if (!isOpen && isTTSPlaying) {
      stopAudio();
    }
  }, [isOpen, isTTSPlaying, stopAudio]);

  // Add welcome message when chat opens for the first time
  useEffect(() => {
    if (isOpen && messages.length === 0 && !sessionId) {
      const welcomeMessage = language === 'hi'
        ? 'नमस्ते! मधु ग्रेन्स में स्वागत है।\n\nहमारे अपने खेत से चक्की आटा, चावल, चना दाल, बेसन और दलिया मिलता है।\n\nमैं आज आपकी कैसे सहायता कर सकता हूँ?'
        : 'Namaste! Welcome to Madhu Grains.\n\nFrom our family farm we offer Chakki Atta, Rice, Chana Dal, Besan and Daliya.\n\nHow can I help you today?';

      setMessages([{
        role: 'assistant',
        content: welcomeMessage
      }]);
    }
  }, [isOpen, messages.length, sessionId, language]);

  return (
    <div className={`chatbot-container ${isOpen ? 'chatbot-open' : ''}`}>
      {/* Chat Toggle Button */}
      {!isOpen && (
        <button
          className="chatbot-toggle"
          onClick={() => setIsOpen(true)}
          aria-label="Open chat"
        >
          <div className="chatbot-icon-wrapper">
            <img src={logoImage} alt="Madhu Grains" className="chatbot-icon-image" />
            <span className="chatbot-notification-badge">1</span>
          </div>
          <div className="chatbot-hover-text">
            {language === 'hi' ? 'चैट करें' : 'Chat with us'}
          </div>
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="chatbot-window">
          {/* Header */}
          <div className="chatbot-header">
            <button className="chatbot-back" onClick={handleBack} aria-label="Back">
              <ArrowLeft size={20} />
            </button>
            <div className="chatbot-header-info">
              <div className="chatbot-avatar">
                <img src={logoImage} alt="Madhu Grains" />
              </div>
              <div className="chatbot-header-text">
                <h4>Madhu Grains</h4>
                <span className="chatbot-status">
                  <span className="chatbot-status-dot"></span>
                  {language === 'hi' ? 'ऑनलाइन' : 'Online'}
                </span>
              </div>
            </div>
            {/* TTS Toggle Button */}
            {isTTSEnabled && (
              <button
                className={`chatbot-tts-toggle ${isTTSOn ? 'active' : ''}`}
                onClick={toggleTTS}
                aria-label={isTTSOn ? 'Turn off voice' : 'Turn on voice'}
                title={language === 'hi'
                  ? (isTTSOn ? 'आवाज़ बंद करें' : 'आवाज़ चालू करें')
                  : (isTTSOn ? 'Turn off voice' : 'Turn on voice')
                }
              >
                {isTTSOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
              </button>
            )}
            <button className="chatbot-close" onClick={() => setIsOpen(false)} aria-label="Close chat">
              <X size={20} />
            </button>
          </div>

          {/* Messages Area */}
          <div className="chatbot-messages">
            {messages.map((msg, index) => (
              <ChatMessage
                key={index}
                message={msg}
                onSpeak={(content) => handleSpeakMessage(content, index)}
                isPlaying={isTTSPlaying && currentPlayingIndex === index}
                isLoadingTTS={isTTSLoading && currentPlayingIndex === index}
                showTTSButton={isTTSEnabled}
              />
            ))}
            {isLoading && (
              <div className="chatbot-typing">
                <Loader className="chatbot-typing-spinner" size={16} />
                <span>{language === 'hi' ? 'टाइप कर रहे हैं...' : 'Typing...'}</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Voice Listening Indicator */}
          {isListening && (
            <div className="voice-listening-indicator">
              <div className="voice-waves">
                <span></span>
                <span></span>
                <span></span>
                <span></span>
                <span></span>
              </div>
              <p>{language === 'hi' ? 'सुन रहे हैं... बोलें' : 'Listening... Speak now'}</p>
            </div>
          )}

          {/* Voice Error Message */}
          {voiceError && (
            <div className="voice-error">
              {voiceError}
            </div>
          )}

          {/* Lead Capture Form - Mandatory */}
          {showLeadForm && !leadCaptured && (
            <LeadCaptureForm
              onSubmit={handleLeadSubmit}
              language={language}
              isMandatory={leadFormRequired}
            />
          )}

          {/* Input Area */}
          <div className={`chatbot-input-container ${leadFormRequired && !leadCaptured ? 'input-disabled' : ''}`}>
            {/* Voice Input Button */}
            {isVoiceSupported && (
              <button
                className={`chatbot-voice-btn ${isListening ? 'listening' : ''}`}
                onClick={handleVoiceClick}
                disabled={isLoading || (leadFormRequired && !leadCaptured)}
                aria-label={isListening ? 'Stop listening' : 'Start voice input'}
                title={language === 'hi' ? (isListening ? 'रुकें' : 'बोलें') : (isListening ? 'Stop' : 'Speak')}
              >
                {isListening ? <MicOff size={18} /> : <Mic size={18} />}
                {isListening && <span className="voice-pulse"></span>}
              </button>
            )}

            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={
                isListening
                  ? (language === 'hi' ? 'बोल रहे हैं...' : 'Listening...')
                  : leadFormRequired && !leadCaptured
                    ? (language === 'hi' ? 'पहले अपनी जानकारी दें' : 'Please fill the form first')
                    : (language === 'hi' ? 'टाइप करें या बोलें...' : 'Type or speak...')
              }
              disabled={isLoading || (leadFormRequired && !leadCaptured)}
              className={`chatbot-input ${isListening ? 'voice-active' : ''}`}
            />
            <button
              onClick={() => sendMessage()}
              disabled={!inputValue.trim() || isLoading || (leadFormRequired && !leadCaptured)}
              className="chatbot-send"
              aria-label="Send message"
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatBot;
