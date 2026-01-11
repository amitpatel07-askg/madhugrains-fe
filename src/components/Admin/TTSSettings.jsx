import React, { useState, useEffect, useRef } from 'react';
import {
  Volume2,
  VolumeX,
  Play,
  Save,
  RefreshCw,
  Check,
  AlertCircle,
  Mic,
  Settings,
  User,
} from 'lucide-react';
import './TTSSettings.css';

const API_URL = 'http://localhost:8000/api/v1';

const TTSSettings = () => {
  const [settings, setSettings] = useState(null);
  const [voices, setVoices] = useState([]);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingVoice, setTestingVoice] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [selectedVoice, setSelectedVoice] = useState(null);
  const [voiceFilter, setVoiceFilter] = useState({ language: 'all', gender: 'all' });

  const audioRef = useRef(null);

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    const token = localStorage.getItem('adminToken');

    try {
      const [settingsRes, voicesRes, statusRes] = await Promise.all([
        fetch(`${API_URL}/admin/tts/settings`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/admin/tts/voices`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/admin/tts/status`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (settingsRes.ok) {
        const settingsData = await settingsRes.json();
        setSettings(settingsData);
      }

      if (voicesRes.ok) {
        const voicesData = await voicesRes.json();
        setVoices(voicesData);
      }

      if (statusRes.ok) {
        const statusData = await statusRes.json();
        setStatus(statusData);
      }
    } catch (error) {
      console.error('Error fetching TTS data:', error);
      setMessage({ type: 'error', text: 'Failed to load TTS settings' });
    } finally {
      setLoading(false);
    }
  };

  const handleSettingsChange = (field, value) => {
    setSettings(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    const token = localStorage.getItem('adminToken');

    try {
      const response = await fetch(`${API_URL}/admin/tts/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(settings),
      });

      if (response.ok) {
        setMessage({ type: 'success', text: 'Settings saved successfully!' });
        setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      } else {
        throw new Error('Failed to save settings');
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to save settings' });
    } finally {
      setSaving(false);
    }
  };

  const handleTestVoice = async (voiceId, language) => {
    setTestingVoice(voiceId);
    const token = localStorage.getItem('adminToken');

    const testText = language.startsWith('hi')
      ? 'नमस्ते, मधु ग्रेन्स में आपका स्वागत है। हम प्रीमियम आटा और दाल प्रदान करते हैं।'
      : 'Hello, welcome to Madhu Grains. We offer premium quality Atta and Dal.';

    try {
      const response = await fetch(
        `${API_URL}/admin/tts/test?voice_id=${voiceId}&text=${encodeURIComponent(testText)}`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.ok) {
        const data = await response.json();
        // Play the audio
        const audioData = `data:${data.content_type};base64,${data.audio_content}`;
        if (audioRef.current) {
          audioRef.current.src = audioData;
          audioRef.current.play();
        }
      } else {
        throw new Error('Failed to test voice');
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to test voice. Check TTS configuration.' });
    } finally {
      setTestingVoice(null);
    }
  };

  const handleUpdateVoice = async (voiceId, updates) => {
    const token = localStorage.getItem('adminToken');

    try {
      const response = await fetch(`${API_URL}/admin/tts/voices/${voiceId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updates),
      });

      if (response.ok) {
        await fetchAllData();
        setMessage({ type: 'success', text: 'Voice updated!' });
        setTimeout(() => setMessage({ type: '', text: '' }), 2000);
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to update voice' });
    }
  };

  const handleSeedVoices = async () => {
    const token = localStorage.getItem('adminToken');

    try {
      const response = await fetch(`${API_URL}/admin/tts/voices/seed`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        await fetchAllData();
        setMessage({ type: 'success', text: 'Default voices seeded!' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to seed voices' });
    }
  };

  const handleReseedVoices = async () => {
    if (!window.confirm('This will delete all voices and reset to defaults. Continue?')) {
      return;
    }

    const token = localStorage.getItem('adminToken');

    try {
      const response = await fetch(`${API_URL}/admin/tts/voices/reseed`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        await fetchAllData();
        setMessage({ type: 'success', text: 'All voices reset to defaults!' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to reseed voices' });
    }
  };

  const filteredVoices = voices.filter(voice => {
    if (voiceFilter.language !== 'all' && !voice.language_code.startsWith(voiceFilter.language)) {
      return false;
    }
    if (voiceFilter.gender !== 'all' && voice.gender !== voiceFilter.gender) {
      return false;
    }
    return true;
  });

  if (loading) {
    return (
      <div className="tts-loading">
        <RefreshCw className="spin" size={32} />
        <p>Loading TTS Settings...</p>
      </div>
    );
  }

  return (
    <div className="tts-settings">
      {/* Hidden audio element for playback */}
      <audio ref={audioRef} />

      {/* Status Message */}
      {message.text && (
        <div className={`tts-message tts-message-${message.type}`}>
          {message.type === 'success' ? <Check size={18} /> : <AlertCircle size={18} />}
          {message.text}
        </div>
      )}

      {/* Service Status Card */}
      <div className="tts-status-card">
        <div className="tts-status-header">
          <h3><Settings size={20} /> TTS Service Status</h3>
          <button onClick={fetchAllData} className="tts-refresh-btn">
            <RefreshCw size={16} />
          </button>
        </div>
        <div className="tts-status-grid">
          <div className="tts-status-item">
            <span className="tts-status-label">Service Available</span>
            <span className={`tts-status-value ${status?.service_available ? 'active' : 'inactive'}`}>
              {status?.service_available ? 'Yes' : 'No'}
            </span>
          </div>
          <div className="tts-status-item">
            <span className="tts-status-label">TTS Enabled</span>
            <span className={`tts-status-value ${status?.is_enabled ? 'active' : 'inactive'}`}>
              {status?.is_enabled ? 'Yes' : 'No'}
            </span>
          </div>
          <div className="tts-status-item">
            <span className="tts-status-label">Active Voices</span>
            <span className="tts-status-value">{status?.active_voices || 0}</span>
          </div>
        </div>
      </div>

      {/* General Settings */}
      {settings && (
        <div className="tts-section">
          <h3><Volume2 size={20} /> General Settings</h3>

          <div className="tts-settings-grid">
            <div className="tts-setting-item">
              <label>
                <input
                  type="checkbox"
                  checked={settings.is_enabled}
                  onChange={(e) => handleSettingsChange('is_enabled', e.target.checked)}
                />
                <span>Enable Text-to-Speech</span>
              </label>
              <p className="tts-setting-desc">Allow users to listen to chatbot responses</p>
            </div>

            <div className="tts-setting-item">
              <label>
                <input
                  type="checkbox"
                  checked={settings.auto_play}
                  onChange={(e) => handleSettingsChange('auto_play', e.target.checked)}
                />
                <span>Auto-play Audio (Default)</span>
              </label>
              <p className="tts-setting-desc">Automatically play audio for responses (users can override)</p>
            </div>

            <div className="tts-setting-item">
              <label>Audio Encoding</label>
              <select
                value={settings.audio_encoding}
                onChange={(e) => handleSettingsChange('audio_encoding', e.target.value)}
              >
                <option value="MP3">MP3 (Recommended)</option>
                <option value="OGG_OPUS">OGG Opus</option>
                <option value="LINEAR16">WAV (Linear16)</option>
              </select>
            </div>

            <div className="tts-setting-item">
              <label>Sample Rate (Hz)</label>
              <select
                value={settings.sample_rate_hertz}
                onChange={(e) => handleSettingsChange('sample_rate_hertz', parseInt(e.target.value))}
              >
                <option value={16000}>16000 Hz</option>
                <option value={22050}>22050 Hz</option>
                <option value={24000}>24000 Hz (Recommended)</option>
                <option value={44100}>44100 Hz</option>
              </select>
            </div>
          </div>

          {/* Default Voice Selection */}
          <div className="tts-default-voices">
            <h4>Default Voices</h4>

            <div className="tts-voice-select-group">
              <div className="tts-voice-select">
                <label>Hindi Voice</label>
                <select
                  value={settings.default_voice_hindi_id || ''}
                  onChange={(e) => handleSettingsChange('default_voice_hindi_id', e.target.value)}
                >
                  <option value="">Select Hindi Voice</option>
                  {voices
                    .filter(v => v.language_code.startsWith('hi') && v.is_active)
                    .map(voice => (
                      <option key={voice.id} value={voice.voice_id}>
                        {voice.name} ({voice.gender})
                      </option>
                    ))
                  }
                </select>
              </div>

              <div className="tts-voice-select">
                <label>English Voice</label>
                <select
                  value={settings.default_voice_english_id || ''}
                  onChange={(e) => handleSettingsChange('default_voice_english_id', e.target.value)}
                >
                  <option value="">Select English Voice</option>
                  {voices
                    .filter(v => v.language_code.startsWith('en') && v.is_active)
                    .map(voice => (
                      <option key={voice.id} value={voice.voice_id}>
                        {voice.name} ({voice.gender})
                      </option>
                    ))
                  }
                </select>
              </div>
            </div>
          </div>

          <button
            className="tts-save-btn"
            onClick={handleSaveSettings}
            disabled={saving}
          >
            {saving ? <RefreshCw className="spin" size={18} /> : <Save size={18} />}
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      )}

      {/* Voice Library */}
      <div className="tts-section">
        <div className="tts-section-header">
          <h3><Mic size={20} /> Voice Library</h3>
          <div className="tts-header-actions">
            <button onClick={handleSeedVoices} className="tts-seed-btn">
              <RefreshCw size={16} /> Update Voices
            </button>
            <button onClick={handleReseedVoices} className="tts-reseed-btn">
              <AlertCircle size={16} /> Reset All Voices
            </button>
          </div>
        </div>

        {/* Voice Filters */}
        <div className="tts-voice-filters">
          <select
            value={voiceFilter.language}
            onChange={(e) => setVoiceFilter(prev => ({ ...prev, language: e.target.value }))}
          >
            <option value="all">All Languages</option>
            <option value="hi">Hindi</option>
            <option value="en">English (Indian)</option>
          </select>

          <select
            value={voiceFilter.gender}
            onChange={(e) => setVoiceFilter(prev => ({ ...prev, gender: e.target.value }))}
          >
            <option value="all">All Genders</option>
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
          </select>
        </div>

        {/* Voice List */}
        <div className="tts-voice-list">
          {filteredVoices.length === 0 ? (
            <div className="tts-no-voices">
              <VolumeX size={32} />
              <p>No voices found. Click "Seed Default Voices" to add voices.</p>
            </div>
          ) : (
            filteredVoices.map(voice => (
              <div
                key={voice.id}
                className={`tts-voice-card ${selectedVoice?.id === voice.id ? 'selected' : ''} ${!voice.is_active ? 'inactive' : ''}`}
                onClick={() => setSelectedVoice(voice)}
              >
                <div className="tts-voice-info">
                  <div className="tts-voice-name">
                    <User size={16} />
                    <span>{voice.name}</span>
                    {!voice.is_active && <span className="tts-inactive-badge">Inactive</span>}
                  </div>
                  <div className="tts-voice-meta">
                    <span className={`tts-gender-badge ${voice.gender.toLowerCase()}`}>
                      {voice.gender}
                    </span>
                    <span className="tts-lang-badge">{voice.language_code}</span>
                    <span className="tts-type-badge">{voice.voice_type}</span>
                  </div>
                </div>

                <div className="tts-voice-actions">
                  <button
                    className="tts-test-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleTestVoice(voice.voice_id, voice.language_code);
                    }}
                    disabled={testingVoice === voice.voice_id}
                  >
                    {testingVoice === voice.voice_id ? (
                      <RefreshCw className="spin" size={16} />
                    ) : (
                      <Play size={16} />
                    )}
                  </button>
                  <button
                    className={`tts-toggle-btn ${voice.is_active ? 'active' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleUpdateVoice(voice.id, { is_active: !voice.is_active });
                    }}
                  >
                    {voice.is_active ? <Volume2 size={16} /> : <VolumeX size={16} />}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Voice Detail Panel */}
        {selectedVoice && (
          <div className="tts-voice-detail">
            <h4>Voice Settings: {selectedVoice.name}</h4>

            <div className="tts-voice-sliders">
              <div className="tts-slider-group">
                <label>Speaking Rate: {selectedVoice.speaking_rate?.toFixed(1)}x</label>
                <input
                  type="range"
                  min="0.5"
                  max="2.0"
                  step="0.1"
                  value={selectedVoice.speaking_rate || 1.0}
                  onChange={(e) => {
                    const value = parseFloat(e.target.value);
                    setSelectedVoice(prev => ({ ...prev, speaking_rate: value }));
                  }}
                />
              </div>

              <div className="tts-slider-group">
                <label>Pitch: {selectedVoice.pitch?.toFixed(1)}</label>
                <input
                  type="range"
                  min="-10"
                  max="10"
                  step="0.5"
                  value={selectedVoice.pitch || 0}
                  onChange={(e) => {
                    const value = parseFloat(e.target.value);
                    setSelectedVoice(prev => ({ ...prev, pitch: value }));
                  }}
                />
              </div>

              <div className="tts-slider-group">
                <label>Volume Gain: {selectedVoice.volume_gain_db?.toFixed(1)} dB</label>
                <input
                  type="range"
                  min="-6"
                  max="6"
                  step="0.5"
                  value={selectedVoice.volume_gain_db || 0}
                  onChange={(e) => {
                    const value = parseFloat(e.target.value);
                    setSelectedVoice(prev => ({ ...prev, volume_gain_db: value }));
                  }}
                />
              </div>
            </div>

            <div className="tts-voice-detail-actions">
              <button
                className="tts-test-btn-lg"
                onClick={() => handleTestVoice(selectedVoice.voice_id, selectedVoice.language_code)}
                disabled={testingVoice === selectedVoice.voice_id}
              >
                <Play size={18} /> Test Voice
              </button>
              <button
                className="tts-save-voice-btn"
                onClick={() => handleUpdateVoice(selectedVoice.id, {
                  speaking_rate: selectedVoice.speaking_rate,
                  pitch: selectedVoice.pitch,
                  volume_gain_db: selectedVoice.volume_gain_db,
                })}
              >
                <Save size={18} /> Save Voice Settings
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TTSSettings;
