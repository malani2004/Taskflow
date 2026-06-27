import { deleteTask, updateTask } from '../api/client';

function statusBadge(s) {
  const cls = { TODO: 'badge-todo', DOING: 'badge-doing', DONE: 'badge-done' };
  return <span className={`badge ${cls[s] ?? ''}`}>{s}</span>;
}
function priorityBadge(p) {
  const cls = { LOW: 'badge-low', MEDIUM: 'badge-medium', HIGH: 'badge-high' };
  return <span className={`badge ${cls[p] ?? ''}`}>{p}</span>;
}

export default function TaskCard({ task, onEdit, onDeleted, onUpdated }) {
  async function markDone() {
    const updated = await updateTask(task.id, {
      title: task.title, description: task.description,
      status: 'DONE', priority: task.priority,
      dueDate: task.dueDate, projectId: task.projectId,
    });
    onUpdated(updated);
  }

  async function handleDelete() {
    if (!confirm(`Delete "${task.title}"?`)) return;
    await deleteTask(task.id);
    onDeleted(task.id);
  }

  return (
    <div className={`task-card ${task.status === 'DONE' ? 'done-card' : ''}`}>
      <div>
        <h4>{task.title}</h4>
        {task.description && <p>{task.description}</p>}
        <div className="task-meta">
          {statusBadge(task.status)}
          {priorityBadge(task.priority)}
          {task.projectName && <span>📁 {task.projectName}</span>}
          {task.dueDate && <span>📅 {task.dueDate}</span>}
        </div>
      </div>
      <div className="task-actions">
        {task.status !== 'DONE' && (
          <button className="btn btn-ghost btn-sm" onClick={markDone} title="Mark done">✓</button>
        )}
        <button className="btn btn-ghost btn-sm" onClick={() => onEdit(task)}>✏️</button>
        <button className="btn btn-danger btn-sm" onClick={handleDelete}>🗑</button>
      </div>
    </div>
  );
}
