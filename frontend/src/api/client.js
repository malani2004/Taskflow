import axios from 'axios';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

const api = axios.create({ baseURL: BASE });

// ── Tasks ──────────────────────────────────────────────────────────────────
export const fetchTasks = (params) => api.get('/tasks', { params }).then(r => r.data);
export const fetchTask  = (id)     => api.get(`/tasks/${id}`).then(r => r.data);
export const createTask = (data)   => api.post('/tasks', data).then(r => r.data);
export const updateTask = (id, d)  => api.put(`/tasks/${id}`, d).then(r => r.data);
export const deleteTask = (id)     => api.delete(`/tasks/${id}`);

// ── Projects ───────────────────────────────────────────────────────────────
export const fetchProjects  = ()      => api.get('/projects').then(r => r.data);
export const createProject  = (data)  => api.post('/projects', data).then(r => r.data);
export const deleteProject  = (id)    => api.delete(`/projects/${id}`);
