import React from 'react';
import { Volume2, VolumeX, Loader } from 'lucide-react';

const ChatMessage = ({ message, onSpeak, isPlaying, isLoadingTTS, showTTSButton }) => {
  const { role, content } = message;

  const handleSpeak = () => {
    if (onSpeak && role === 'assistant') {
      onSpeak(content);
    }
  };

  return (
    <div className={`chat-message chat-message-${role}`}>
      <div className="chat-message-content">
        {content}
      </div>
      {/* TTS button for assistant messages only */}
      {role === 'assistant' && showTTSButton && (
        <button
          className={`chat-message-speak-btn ${isPlaying ? 'playing' : ''}`}
          onClick={handleSpeak}
          disabled={isLoadingTTS}
          aria-label={isPlaying ? 'Stop speaking' : 'Listen to message'}
          title={isPlaying ? 'Playing...' : 'Listen'}
        >
          {isLoadingTTS ? (
            <Loader size={14} className="speak-btn-spinner" />
          ) : isPlaying ? (
            <VolumeX size={14} />
          ) : (
            <Volume2 size={14} />
          )}
        </button>
      )}
    </div>
  );
};

export default ChatMessage;
