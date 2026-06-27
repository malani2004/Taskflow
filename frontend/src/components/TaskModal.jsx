import { useState, useEffect } from 'react';
import { createTask, updateTask } from '../api/client';

const STATUSES  = ['TODO','DOING','DONE'];
const PRIORITIES = ['LOW','MEDIUM','HIGH'];

export default function TaskModal({ task, projects, onClose, onSaved }) {
  const isEdit = !!task;

  const [form, setForm] = useState({
    title:       task?.title       ?? '',
    description: task?.description ?? '',
    status:      task?.status      ?? 'TODO',
    priority:    task?.priority    ?? 'MEDIUM',
    dueDate:     task?.dueDate     ?? '',
    projectId:   task?.projectId   ?? '',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverErr, setServerErr] = useState('');

  function set(field, val) {
    setForm(f => ({ ...f, [field]: val }));
    setErrors(e => ({ ...e, [field]: undefined }));
  }

  async function handleSubmit() {
    setSaving(true);
    setServerErr('');
    try {
      const payload = {
        ...form,
        projectId: form.projectId ? Number(form.projectId) : null,
        dueDate: form.dueDate || null,
      };
      const saved = isEdit
        ? await updateTask(task.id, payload)
        : await createTask(payload);
      onSaved(saved);
    } catch (err) {
      const data = err.response?.data;
      if (data?.status === 422 && typeof data.message === 'object') {
        setErrors(data.message);
      } else {
        setServerErr(data?.message || 'Something went wrong');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <h2>{isEdit ? 'Edit Task' : 'New Task'}</h2>

        {serverErr && <div className="error-banner">{serverErr}</div>}

        <div className="form-group">
          <label>Title *</label>
          <input value={form.title} onChange={e => set('title', e.target.value)} placeholder="What needs to be done?" />
          {errors.title && <span className="err">{errors.title}</span>}
        </div>

        <div className="form-group">
          <label>Description</label>
          <textarea value={form.description} onChange={e => set('description', e.target.value)} placeholder="Optional details..." />
          {errors.description && <span className="err">{errors.description}</span>}
        </div>

        <div className="two-col">
          <div className="form-group">
            <label>Status *</label>
            <select value={form.status} onChange={e => set('status', e.target.value)}>
              {STATUSES.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Priority *</label>
            <select value={form.priority} onChange={e => set('priority', e.target.value)}>
              {PRIORITIES.map(p => <option key={p}>{p}</option>)}
            </select>
          </div>
        </div>

        <div className="two-col">
          <div className="form-group">
            <label>Due Date</label>
            <input type="date" value={form.dueDate} onChange={e => set('dueDate', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Project</label>
            <select value={form.projectId} onChange={e => set('projectId', e.target.value)}>
              <option value="">— None —</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Task'}
          </button>
        </div>
      </div>
    </div>
  );
}
