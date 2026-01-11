import React, { useState, useEffect } from 'react';
import {
  Bot,
  Save,
  RefreshCw,
  Check,
  AlertCircle,
  Settings,
  Key,
  MessageSquare,
  Zap,
  RotateCcw,
  Play,
  Eye,
  EyeOff,
} from 'lucide-react';
import './LLMSettings.css';

const API_URL = 'http://localhost:8000/api/v1';

const LLMSettings = () => {
  const [settings, setSettings] = useState(null);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [showClaudeKey, setShowClaudeKey] = useState(false);
  const [newGeminiKey, setNewGeminiKey] = useState('');
  const [newClaudeKey, setNewClaudeKey] = useState('');

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    const token = localStorage.getItem('adminToken');

    try {
      const [settingsRes, statusRes] = await Promise.all([
        fetch(`${API_URL}/admin/llm/settings`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/admin/llm/status`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (settingsRes.ok) {
        const settingsData = await settingsRes.json();
        setSettings(settingsData);
      }

      if (statusRes.ok) {
        const statusData = await statusRes.json();
        setStatus(statusData);
      }
    } catch (error) {
      console.error('Error fetching LLM data:', error);
      setMessage({ type: 'error', text: 'Failed to load LLM settings' });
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
      const updateData = { ...settings };

      // Add API keys if provided
      if (newGeminiKey) {
        updateData.gemini_api_key = newGeminiKey;
      }
      if (newClaudeKey) {
        updateData.claude_api_key = newClaudeKey;
      }

      const response = await fetch(`${API_URL}/admin/llm/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updateData),
      });

      if (response.ok) {
        const updatedSettings = await response.json();
        setSettings(updatedSettings);
        setNewGeminiKey('');
        setNewClaudeKey('');
        setMessage({ type: 'success', text: 'Settings saved successfully!' });
        setTimeout(() => setMessage({ type: '', text: '' }), 3000);
        // Refresh status
        fetchAllData();
      } else {
        throw new Error('Failed to save settings');
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to save settings' });
    } finally {
      setSaving(false);
    }
  };

  const handleResetPrompt = async () => {
    if (!window.confirm('Reset system prompt to default? This will overwrite your custom prompt.')) {
      return;
    }

    const token = localStorage.getItem('adminToken');

    try {
      const response = await fetch(`${API_URL}/admin/llm/reset-prompt`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        await fetchAllData();
        setMessage({ type: 'success', text: 'System prompt reset to default!' });
        setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to reset prompt' });
    }
  };

  const handleTestLLM = async () => {
    setTesting(true);
    setTestResult(null);
    const token = localStorage.getItem('adminToken');

    try {
      const response = await fetch(
        `${API_URL}/admin/llm/test?test_message=${encodeURIComponent('Tell me about your Atta products')}`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.ok) {
        const result = await response.json();
        setTestResult(result);
      } else {
        throw new Error('Failed to test LLM');
      }
    } catch (error) {
      setTestResult({
        success: false,
        response: 'Failed to connect to LLM service. Check your API keys.',
      });
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return (
      <div className="llm-loading">
        <RefreshCw className="spin" size={32} />
        <p>Loading LLM Settings...</p>
      </div>
    );
  }

  return (
    <div className="llm-settings">
      {/* Status Message */}
      {message.text && (
        <div className={`llm-message llm-message-${message.type}`}>
          {message.type === 'success' ? <Check size={18} /> : <AlertCircle size={18} />}
          {message.text}
        </div>
      )}

      {/* Service Status Card */}
      <div className="llm-status-card">
        <div className="llm-status-header">
          <h3><Settings size={20} /> LLM Service Status</h3>
          <button onClick={fetchAllData} className="llm-refresh-btn">
            <RefreshCw size={16} />
          </button>
        </div>
        <div className="llm-status-grid">
          <div className="llm-status-item">
            <span className="llm-status-label">Service Enabled</span>
            <span className={`llm-status-value ${status?.is_enabled ? 'active' : 'inactive'}`}>
              {status?.is_enabled ? 'Yes' : 'No'}
            </span>
          </div>
          <div className="llm-status-item">
            <span className="llm-status-label">Active Provider</span>
            <span className="llm-status-value provider">
              {status?.active_provider === 'gemini' ? 'Google Gemini' : 'Anthropic Claude'}
            </span>
          </div>
          <div className="llm-status-item">
            <span className="llm-status-label">Gemini API Key</span>
            <span className={`llm-status-value ${status?.gemini_available ? 'active' : 'inactive'}`}>
              {status?.gemini_available ? 'Configured' : 'Not Set'}
            </span>
          </div>
          <div className="llm-status-item">
            <span className="llm-status-label">Claude API Key</span>
            <span className={`llm-status-value ${status?.claude_available ? 'active' : 'inactive'}`}>
              {status?.claude_available ? 'Configured' : 'Not Set'}
            </span>
          </div>
        </div>
      </div>

      {/* Provider Selection */}
      {settings && (
        <div className="llm-section">
          <h3><Zap size={20} /> LLM Provider Selection</h3>

          <div className="llm-provider-toggle">
            <button
              className={`llm-provider-btn ${settings.active_provider === 'gemini' ? 'active' : ''}`}
              onClick={() => handleSettingsChange('active_provider', 'gemini')}
            >
              <div className="provider-icon gemini">G</div>
              <div className="provider-info">
                <span className="provider-name">Google Gemini</span>
                <span className="provider-desc">Fast and efficient</span>
              </div>
              {settings.active_provider === 'gemini' && <Check size={20} className="provider-check" />}
            </button>

            <button
              className={`llm-provider-btn ${settings.active_provider === 'claude' ? 'active' : ''}`}
              onClick={() => handleSettingsChange('active_provider', 'claude')}
            >
              <div className="provider-icon claude">C</div>
              <div className="provider-info">
                <span className="provider-name">Anthropic Claude</span>
                <span className="provider-desc">Advanced reasoning</span>
              </div>
              {settings.active_provider === 'claude' && <Check size={20} className="provider-check" />}
            </button>
          </div>

          <div className="llm-setting-item checkbox-item">
            <label>
              <input
                type="checkbox"
                checked={settings.is_enabled}
                onChange={(e) => handleSettingsChange('is_enabled', e.target.checked)}
              />
              <span>Enable Chatbot LLM</span>
            </label>
            <p className="llm-setting-desc">When disabled, chatbot will show fallback message</p>
          </div>
        </div>
      )}

      {/* API Keys Section */}
      {settings && (
        <div className="llm-section">
          <h3><Key size={20} /> API Keys</h3>
          <p className="llm-section-desc">
            API keys are stored securely. Enter a new key to update.
          </p>

          <div className="llm-api-keys">
            <div className="llm-api-key-item">
              <label>Gemini API Key</label>
              <div className="llm-key-input-group">
                <input
                  type={showGeminiKey ? 'text' : 'password'}
                  value={newGeminiKey}
                  onChange={(e) => setNewGeminiKey(e.target.value)}
                  placeholder={settings.has_gemini_key ? '••••••••••••••••' : 'Enter Gemini API key'}
                />
                <button
                  type="button"
                  className="llm-key-toggle"
                  onClick={() => setShowGeminiKey(!showGeminiKey)}
                >
                  {showGeminiKey ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {settings.has_gemini_key && (
                <span className="llm-key-status configured">Key configured</span>
              )}
            </div>

            <div className="llm-api-key-item">
              <label>Claude API Key</label>
              <div className="llm-key-input-group">
                <input
                  type={showClaudeKey ? 'text' : 'password'}
                  value={newClaudeKey}
                  onChange={(e) => setNewClaudeKey(e.target.value)}
                  placeholder={settings.has_claude_key ? '••••••••••••••••' : 'Enter Claude API key'}
                />
                <button
                  type="button"
                  className="llm-key-toggle"
                  onClick={() => setShowClaudeKey(!showClaudeKey)}
                >
                  {showClaudeKey ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {settings.has_claude_key && (
                <span className="llm-key-status configured">Key configured</span>
              )}
            </div>
          </div>

          <div className="llm-model-settings">
            <div className="llm-model-item">
              <label>Gemini Model</label>
              <select
                value={settings.gemini_model}
                onChange={(e) => handleSettingsChange('gemini_model', e.target.value)}
              >
                <option value="gemini-2.0-flash">Gemini 2.0 Flash (Recommended)</option>
                <option value="gemini-1.5-pro">Gemini 1.5 Pro</option>
                <option value="gemini-1.5-flash">Gemini 1.5 Flash</option>
              </select>
            </div>

            <div className="llm-model-item">
              <label>Claude Model</label>
              <select
                value={settings.claude_model}
                onChange={(e) => handleSettingsChange('claude_model', e.target.value)}
              >
                <option value="claude-sonnet-4-20250514">Claude Sonnet 4 (Recommended)</option>
                <option value="claude-3-5-sonnet-20241022">Claude 3.5 Sonnet</option>
                <option value="claude-3-haiku-20240307">Claude 3 Haiku (Fast)</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* System Prompt Section */}
      {settings && (
        <div className="llm-section">
          <div className="llm-section-header">
            <h3><MessageSquare size={20} /> System Prompt</h3>
            <button onClick={handleResetPrompt} className="llm-reset-btn">
              <RotateCcw size={16} /> Reset to Default
            </button>
          </div>
          <p className="llm-section-desc">
            This prompt defines how the chatbot behaves. Edit to change product info, prices, or behavior.
          </p>

          <textarea
            className="llm-prompt-textarea"
            value={settings.system_prompt}
            onChange={(e) => handleSettingsChange('system_prompt', e.target.value)}
            rows={15}
            placeholder="Enter system prompt..."
          />

          <div className="llm-response-settings">
            <div className="llm-setting-row">
              <div className="llm-setting-item">
                <label>Max Response Tokens</label>
                <input
                  type="number"
                  value={settings.max_tokens}
                  onChange={(e) => handleSettingsChange('max_tokens', parseInt(e.target.value))}
                  min={100}
                  max={4000}
                />
              </div>

              <div className="llm-setting-item">
                <label>Lead Capture After (messages)</label>
                <input
                  type="number"
                  value={settings.lead_trigger_count}
                  onChange={(e) => handleSettingsChange('lead_trigger_count', parseInt(e.target.value))}
                  min={1}
                  max={10}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Welcome Messages Section */}
      {settings && (
        <div className="llm-section">
          <h3><Bot size={20} /> Welcome Messages</h3>

          <div className="llm-welcome-messages">
            <div className="llm-welcome-item">
              <label>English Welcome Message</label>
              <textarea
                value={settings.welcome_message_en || ''}
                onChange={(e) => handleSettingsChange('welcome_message_en', e.target.value)}
                rows={3}
                placeholder="Enter English welcome message..."
              />
            </div>

            <div className="llm-welcome-item">
              <label>Hindi Welcome Message</label>
              <textarea
                value={settings.welcome_message_hi || ''}
                onChange={(e) => handleSettingsChange('welcome_message_hi', e.target.value)}
                rows={3}
                placeholder="Enter Hindi welcome message..."
              />
            </div>

            <div className="llm-welcome-item">
              <label>Fallback Response (when LLM fails)</label>
              <textarea
                value={settings.fallback_response || ''}
                onChange={(e) => handleSettingsChange('fallback_response', e.target.value)}
                rows={3}
                placeholder="Enter fallback response..."
              />
            </div>
          </div>
        </div>
      )}

      {/* Test Section */}
      <div className="llm-section">
        <h3><Play size={20} /> Test LLM</h3>
        <p className="llm-section-desc">
          Send a test message to verify your LLM configuration is working correctly.
        </p>

        <div className="llm-test-area">
          <button
            className="llm-test-btn"
            onClick={handleTestLLM}
            disabled={testing}
          >
            {testing ? (
              <>
                <RefreshCw className="spin" size={18} />
                Testing...
              </>
            ) : (
              <>
                <Play size={18} />
                Test with: "Tell me about your Atta products"
              </>
            )}
          </button>

          {testResult && (
            <div className={`llm-test-result ${testResult.success ? 'success' : 'error'}`}>
              <div className="test-result-header">
                {testResult.success ? <Check size={18} /> : <AlertCircle size={18} />}
                <span>
                  {testResult.success ? 'Test Successful' : 'Test Failed'} - {testResult.provider}
                </span>
              </div>
              <div className="test-result-content">
                {testResult.response}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Save Button */}
      <div className="llm-save-section">
        <button
          className="llm-save-btn"
          onClick={handleSaveSettings}
          disabled={saving}
        >
          {saving ? <RefreshCw className="spin" size={18} /> : <Save size={18} />}
          {saving ? 'Saving...' : 'Save All Settings'}
        </button>
      </div>
    </div>
  );
};

export default LLMSettings;
