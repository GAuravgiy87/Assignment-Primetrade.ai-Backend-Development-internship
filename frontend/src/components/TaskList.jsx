const STATUS_OPTIONS = ['pending', 'in_progress', 'completed'];

export default function TaskList({ tasks, onStatusChange, onDelete }) {
  if (!tasks.length) {
    return <div className="empty-state">No tasks yet — add your first one above.</div>;
  }

  return (
    <div className="task-list">
      {tasks.map((task) => (
        <div className="task-item" key={task.id}>
          <div className="task-main">
            <h4>{task.title}</h4>
            {task.description && <p>{task.description}</p>}
          </div>
          <div className="task-actions">
            <span className={`status-pill status-${task.status}`}>{task.status.replace('_', ' ')}</span>
            <select
              value={task.status}
              onChange={(e) => onStatusChange(task.id, e.target.value)}
              style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }}
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s.replace('_', ' ')}
                </option>
              ))}
            </select>
            <button className="btn-danger" onClick={() => onDelete(task.id)}>
              Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
