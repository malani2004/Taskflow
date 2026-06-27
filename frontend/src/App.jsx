import { useState, useEffect, useCallback } from 'react';
import './index.css';
import { fetchTasks, fetchProjects, deleteProject } from './api/client';
import TaskCard from './components/TaskCard';
import TaskModal from './components/TaskModal';
import ProjectModal from './components/ProjectModal';

const PAGE_SIZE = 10;

export default function App() {
  const [view, setView] = useState('tasks');

  const [tasks,        setTasks]        = useState([]);
  const [totalPages,   setTotalPages]   = useState(0);
  const [totalItems,   setTotalItems]   = useState(0);
  const [page,         setPage]         = useState(0);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [taskError,    setTaskError]    = useState('');

  const [filterStatus,   setFilterStatus]   = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterProject,  setFilterProject]  = useState('');
  const [sortBy,         setSortBy]         = useState('createdAt');
  const [sortDir,        setSortDir]        = useState('desc');

  const [projects, setProjects] = useState([]);

  const [editingTask,      setEditingTask]      = useState(null);
  const [showProjectModal, setShowProjectModal] = useState(false);

  useEffect(() => {
    fetchProjects().then(setProjects).catch(console.error);
  }, []);

  const loadTasks = useCallback(async () => {
    setLoadingTasks(true);
    setTaskError('');
    try {
      const params = {
        page, size: PAGE_SIZE, sortBy, sortDir,
        ...(filterStatus   && { status:    filterStatus }),
        ...(filterPriority && { priority:  filterPriority }),
        ...(filterProject  && { projectId: filterProject }),
      };
      const data = await fetchTasks(params);
      setTasks(data.content);
      setTotalPages(data.totalPages);
      setTotalItems(data.totalElements);
    } catch {
      setTaskError('Failed to load tasks. Is the API running on port 8080?');
    } finally {
      setLoadingTasks(false);
    }
  }, [page, sortBy, sortDir, filterStatus, filterPriority, filterProject]);

  useEffect(() => { loadTasks(); }, [loadTasks]);

  function applyFilter(setter) {
    return (val) => { setter(val); setPage(0); };
  }

  function onTaskSaved() {
    setEditingTask(null);
    loadTasks();
    fetchProjects().then(setProjects);
  }

  function onTaskDeleted(id) {
    setTasks(t => t.filter(x => x.id !== id));
    setTotalItems(n => n - 1);
    fetchProjects().then(setProjects);
  }

  function onTaskUpdated(updated) {
    setTasks(ts => ts.map(t => t.id === updated.id ? updated : t));
  }

  function onProjectSaved(p) {
    setProjects(ps => [...ps, p]);
    setShowProjectModal(false);
  }

  async function handleDeleteProject(id) {
    if (!confirm('Delete this project and all its tasks?')) return;
    await deleteProject(id);
    setProjects(ps => ps.filter(p => p.id !== id));
    loadTasks();
  }

  return (
    <div className="app-shell">
      <header className="top-bar">
        <span className="logo">⚡ TaskFlow</span>
        <span style={{ color: 'var(--muted)', fontSize: 12 }}>Task Management</span>
      </header>

      <aside className="sidebar">
        <h3>Views</h3>
        <button className={`sidebar-item ${view === 'tasks' ? 'active' : ''}`} onClick={() => setView('tasks')}>
          ☑ All Tasks
        </button>
        <button className={`sidebar-item ${view === 'projects' ? 'active' : ''}`} onClick={() => setView('projects')}>
          📁 Projects
        </button>

        <h3 style={{ marginTop: 20 }}>Projects</h3>
        {projects.map(p => (
          <button key={p.id}
            className={`sidebar-item ${String(filterProject) === String(p.id) ? 'active' : ''}`}
            onClick={() => {
              applyFilter(setFilterProject)(String(filterProject) === String(p.id) ? '' : p.id);
              setView('tasks');
            }}>
            {p.name}
          </button>
        ))}
        <button className="sidebar-item" onClick={() => setShowProjectModal(true)} style={{ color: 'var(--accent2)' }}>
          + New Project
        </button>
      </aside>

      <main className="main-content">
        {view === 'tasks' && (
          <>
            <div className="page-header">
              <h1>
                Tasks
                {filterProject ? ` — ${projects.find(p => String(p.id) === String(filterProject))?.name ?? ''}` : ''}
              </h1>
              <button className="btn btn-primary" onClick={() => setEditingTask(false)}>+ New Task</button>
            </div>

            {taskError && <div className="error-banner">{taskError}</div>}

            <div className="filter-row">
              <select value={filterStatus} onChange={e => applyFilter(setFilterStatus)(e.target.value)}>
                <option value="">All statuses</option>
                <option>TODO</option><option>DOING</option><option>DONE</option>
              </select>
              <select value={filterPriority} onChange={e => applyFilter(setFilterPriority)(e.target.value)}>
                <option value="">All priorities</option>
                <option>LOW</option><option>MEDIUM</option><option>HIGH</option>
              </select>
              <select value={sortBy} onChange={e => { setSortBy(e.target.value); setPage(0); }}>
                <option value="createdAt">Sort: Created</option>
                <option value="dueDate">Sort: Due Date</option>
                <option value="priority">Sort: Priority</option>
                <option value="title">Sort: Title</option>
              </select>
              <select value={sortDir} onChange={e => { setSortDir(e.target.value); setPage(0); }}>
                <option value="asc">Asc ↑</option>
                <option value="desc">Desc ↓</option>
              </select>
              {(filterStatus || filterPriority || filterProject) && (
                <button className="btn btn-ghost btn-sm" onClick={() => {
                  setFilterStatus(''); setFilterPriority(''); setFilterProject(''); setPage(0);
                }}>Clear filters ✕</button>
              )}
            </div>

            {loadingTasks ? (
              <div className="empty-state">Loading tasks…</div>
            ) : tasks.length === 0 ? (
              <div className="empty-state">
                <p style={{ fontSize: 32, marginBottom: 8 }}>📋</p>
                <p>No tasks here. Create one to get started.</p>
              </div>
            ) : (
              <div className="task-list">
                {tasks.map(t => (
                  <TaskCard key={t.id} task={t}
                    onEdit={setEditingTask}
                    onDeleted={onTaskDeleted}
                    onUpdated={onTaskUpdated}
                  />
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <div className="pagination">
                <button className="btn btn-ghost btn-sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>← Prev</button>
                <span>Page {page + 1} of {totalPages} &nbsp;·&nbsp; {totalItems} tasks</span>
                <button className="btn btn-ghost btn-sm" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>Next →</button>
              </div>
            )}
          </>
        )}

        {view === 'projects' && (
          <>
            <div className="page-header">
              <h1>Projects</h1>
              <button className="btn btn-primary" onClick={() => setShowProjectModal(true)}>+ New Project</button>
            </div>
            {projects.length === 0 ? (
              <div className="empty-state">
                <p style={{ fontSize: 32, marginBottom: 8 }}>📁</p>
                <p>No projects yet.</p>
              </div>
            ) : (
              <div className="task-list">
                {projects.map(p => (
                  <div key={p.id} className="task-card">
                    <div>
                      <h4>{p.name}</h4>
                      {p.description && <p>{p.description}</p>}
                      <div className="task-meta">
                        <span>{p.taskCount} task{p.taskCount !== 1 ? 's' : ''}</span>
                      </div>
                    </div>
                    <div className="task-actions">
                      <button className="btn btn-ghost btn-sm" onClick={() => {
                        setFilterProject(p.id); setView('tasks');
                      }}>View tasks</button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDeleteProject(p.id)}>🗑</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {editingTask !== null && (
        <TaskModal
          task={editingTask || null}
          projects={projects}
          onClose={() => setEditingTask(null)}
          onSaved={onTaskSaved}
        />
      )}
      {showProjectModal && (
        <ProjectModal onClose={() => setShowProjectModal(false)} onSaved={onProjectSaved} />
      )}
    </div>
  );
}
