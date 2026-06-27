import { useState } from 'react';
import { createProject } from '../api/client';

export default function ProjectModal({ onClose, onSaved }) {
  const [name, setName]   = useState('');
  const [desc, setDesc]   = useState('');
  const [err, setErr]     = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit() {
    if (!name.trim()) { setErr('Name is required'); return; }
    setSaving(true);
    try {
      const project = await createProject({ name: name.trim(), description: desc.trim() });
      onSaved(project);
    } catch (e) {
      setErr(e.response?.data?.message?.name || e.response?.data?.message || 'Failed to create project');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <h2>New Project</h2>
        {err && <div className="error-banner">{err}</div>}
        <div className="form-group">
          <label>Name *</label>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Project name" />
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea value={desc} onChange={e => setDesc(e.target.value)} placeholder="Optional description" />
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Creating…' : 'Create Project'}
          </button>
        </div>
      </div>
    </div>
  );
}
