import React from 'react';
import { Volume2, VolumeX, Loader } from 'lucide-react';

// Turn https:// links in a reply (e.g. the WhatsApp link) into clickable links, as React elements (no raw HTML).
const URL_RE = /(https?:\/\/[^\s)]+)/g;
const linkify = (text) =>
  String(text).split(URL_RE).map((part, i) =>
    i % 2 === 1 ? (
      <a key={i} href={part.replace(/[.,!?]+$/, '')} target="_blank" rel="noopener noreferrer" className="chat-message-link">
        {part.replace(/^https?:\/\//, '').replace(/\?.*$/, '').replace(/[.,!?]+$/, '')}
      </a>
    ) : (
      part
    )
  );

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
        {role === 'assistant' ? linkify(content) : content}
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
