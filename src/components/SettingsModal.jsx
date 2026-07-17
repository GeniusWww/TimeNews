import { useState, useEffect } from 'react';
import { getApiKey, setApiKey, getModel, setModel } from '../utils/aiService';
import './SettingsModal.css';

export default function SettingsModal({ isOpen, onClose }) {
  const [key, setKey] = useState('');
  const [model, setModelState] = useState('deepseek-chat');
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setKey(getApiKey());
      setModelState(getModel());
      setSaved(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    setApiKey(key);
    setModel(model);
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 800);
  };

  const handleBackdrop = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div className="modal-backdrop" onClick={handleBackdrop}>
      <div className="modal">
        <div className="modal-header">
          <h3>⚙️ AI 设置</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">DeepSeek API Key</label>
            <div className="input-row">
              <input
                type={showKey ? 'text' : 'password'}
                className="form-input"
                placeholder="sk-..."
                value={key}
                onChange={(e) => setKey(e.target.value)}
              />
              <button
                className="toggle-vis"
                onClick={() => setShowKey(!showKey)}
                title={showKey ? '隐藏' : '显示'}
              >
                {showKey ? '🙈' : '👁️'}
              </button>
            </div>
            <p className="form-hint">
              前往 <a href="https://platform.deepseek.com/api_keys" target="_blank" rel="noopener">platform.deepseek.com</a> 获取
            </p>
          </div>

          <div className="form-group">
            <label className="form-label">模型</label>
            <select
              className="form-select"
              value={model}
              onChange={(e) => setModelState(e.target.value)}
            >
              <option value="deepseek-v4-flash">DeepSeek V4 Flash (快速，推荐)</option>
              <option value="deepseek-v4-pro">DeepSeek V4 Pro (深度推理，更慢更贵)</option>
            </select>
          </div>
        </div>

        <div className="modal-footer">
          {saved && <span className="saved-msg">✅ 已保存</span>}
          <button className="btn-cancel" onClick={onClose}>取消</button>
          <button className="btn-save" onClick={handleSave} disabled={!key.trim()}>
            保存
          </button>
        </div>
      </div>
    </div>
  );
}
