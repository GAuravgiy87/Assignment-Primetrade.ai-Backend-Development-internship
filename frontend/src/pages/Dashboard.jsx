import { useEffect, useState, useCallback } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext.jsx';
import TaskForm from '../components/TaskForm.jsx';
import TaskList from '../components/TaskList.jsx';
import Alert from '../components/Alert.jsx';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/tasks');
      setTasks(data.data.tasks);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const flashSuccess = (msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(''), 2500);
  };

  const handleCreate = async (payload) => {
    try {
      await api.post('/tasks', payload);
      flashSuccess('Task created');
      fetchTasks();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create task');
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await api.put(`/tasks/${id}`, { status });
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update task');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/tasks/${id}`);
      setTasks((prev) => prev.filter((t) => t.id !== id));
      flashSuccess('Task deleted');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete task');
    }
  };

  return (
    <div>
      <div className="navbar">
        <div>
          <strong>Task Manager</strong>
        </div>
        <div className="user-info">
          {user?.name} ({user?.email})
          <span className="badge">{user?.role}</span>
          <button className="btn-secondary" style={{ marginLeft: 16 }} onClick={logout}>
            Log out
          </button>
        </div>
      </div>

      <div className="container wide">
        <h2>Your Tasks</h2>
        <p className="subtitle">
          {user?.role === 'admin' ? 'Viewing all tasks (admin access)' : 'Create, update, and manage your tasks'}
        </p>

        <Alert type="error" message={error} />
        <Alert type="success" message={success} />

        <TaskForm onCreate={handleCreate} />

        {loading ? <div className="loading">Loading tasks...</div> : <TaskList tasks={tasks} onStatusChange={handleStatusChange} onDelete={handleDelete} />}
      </div>
    </div>
  );
}
