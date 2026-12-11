import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useAppContext } from '../context/AppContext';
import './TodoWidget.css';

const MAX_TITLE_LEN = 80;
const MAX_DESC_LEN  = 300;

// Higher priority = lower sort number
const PRIORITY_ORDER = { high: 0, medium: 1, low: 2, none: 3 };

const TodoWidget = () => {
  const { showToast, language, t, syncRevision, syncSection } = useAppContext();
  const PRIORITY_CONFIG = {
    none:   { label: t.todo.priorities.none,   color: 'var(--text-secondary)', dotColor: 'rgba(152, 147, 139, 0.5)' },
    low:    { label: t.todo.priorities.low,    color: '#4ade80', dotColor: '#4ade80' },
    medium: { label: t.todo.priorities.medium, color: '#e5b567', dotColor: '#e5b567' },
    high:   { label: t.todo.priorities.high,   color: '#e06c75', dotColor: '#e06c75' },
  };
  const readStoredTodos = () => {
    try {
      const saved = localStorage.getItem('looksmaxxing_todos');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return [];
  };
  const [todos, setTodos] = useState(readStoredTodos);

  useEffect(() => {
    if (syncRevision === 0) return;
    setTodos(readStoredTodos());
  }, [syncRevision]);

  const updateTodosAndSync = (updater) => {
    const next = typeof updater === 'function' ? updater(todos) : updater;
    setTodos(next);
    localStorage.setItem('looksmaxxing_todos', JSON.stringify(next));
    syncSection('todos', { items: next });
  };

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [draftText, setDraftText]         = useState('');
  const [draftDesc, setDraftDesc]         = useState('');
  const [draftDeadline, setDraftDeadline] = useState('');
  const [draftPriority, setDraftPriority] = useState('none');
  const inputRef = useRef(null);

  const [draggedId, setDraggedId] = useState(null);



  const openAddModal = () => {
    setEditingId(null);
    setDraftText('');
    setDraftDesc('');
    setDraftDeadline('');
    setDraftPriority('none');
    setIsModalOpen(true);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const openEditModal = (todo) => {
    setEditingId(todo.id);
    setDraftText(todo.text);
    setDraftDesc(todo.desc || '');
    setDraftDeadline(todo.deadline || '');
    setDraftPriority(todo.priority || 'none');
    setIsModalOpen(true);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setDraftText('');
    setDraftDesc('');
    setDraftDeadline('');
    setDraftPriority('none');
  };

  const handleSave = () => {
    if (!draftText.trim()) return;
    const text = draftText.trim().slice(0, MAX_TITLE_LEN);
    const desc = draftDesc.trim().slice(0, MAX_DESC_LEN);

    if (editingId) {
      updateTodosAndSync(prev => prev.map(tItem =>
        tItem.id === editingId
          ? { ...tItem, text, desc, deadline: draftDeadline, priority: draftPriority }
          : tItem
      ));
      showToast(t.todo.updatedToast);
    } else {
      updateTodosAndSync(prev => [
        ...prev,
        {
          id: Date.now().toString(),
          text,
          desc,
          deadline: draftDeadline,
          priority: draftPriority,
          done: false,
        },
      ]);
      showToast(t.todo.addedToast);
    }
    closeModal();
  };

  const handleDelete = () => {
    if (editingId) {
      updateTodosAndSync(prev => prev.filter(item => item.id !== editingId));
      showToast(t.todo.deletedToast);
    }
    closeModal();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSave(); }
    if (e.key === 'Escape') closeModal();
  };

  // Drag & Drop
  const handleDragStart = (e, id) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };
  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };
  const handleDrop = (e, targetStatus) => {
    e.preventDefault();
    if (!draggedId) return;
    updateTodosAndSync(prev => prev.map(t => t.id === draggedId ? { ...t, done: targetStatus } : t));
    setDraggedId(null);
  };

  // Sort pending by priority then by creation order
  const sorted = (list) =>
    [...list].sort((a, b) =>
      (PRIORITY_ORDER[a.priority ?? 'none'] ?? 3) - (PRIORITY_ORDER[b.priority ?? 'none'] ?? 3)
    );

  const pendingTodos = sorted(todos.filter(t => !t.done));
  const doneTodos    = todos.filter(t => t.done);

  const PriorityDot = ({ priority }) => {
    if (priority === 'none') return null; // hide dot if none
    const cfg = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.none;
    return (
      <span
        className="priority-dot"
        style={{ background: cfg.color }}
        title={cfg.label}
      />
    );
  };

  const TodoCard = ({ todo, isDone }) => (
    <div
      className={`todo-item ${isDone ? 'done' : ''} ${draggedId === todo.id ? 'dragging' : ''}`}
      draggable
      onDragStart={(e) => handleDragStart(e, todo.id)}
      onDragEnd={() => setDraggedId(null)}
      onClick={() => openEditModal(todo)}
    >
      <div className="todo-content">
        <div className="todo-title-row">
          {!isDone && <PriorityDot priority={todo.priority} />}
          <span className="todo-text">{todo.text}</span>
        </div>
        {todo.desc && <span className="todo-desc">{todo.desc}</span>}
        {todo.deadline && (
          <span className="todo-deadline">
            {new Date(todo.deadline).toLocaleDateString(language === 'en' ? 'en-US' : 'ru-RU')}
          </span>
        )}
      </div>
    </div>
  );

  return (
    <div className="widget todo-widget">
      <h2>{t.todo.title}</h2>

      <div className="todo-splits">
        {/* PENDING */}
        <div
          className="todo-section pending-section"
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, false)}
        >
          <div className="todo-list custom-scrollbar">
            {pendingTodos.length === 0 ? (
              <p className="text-muted todo-empty">{t.todo.noPending}</p>
            ) : (
              pendingTodos.map(todo => <TodoCard key={todo.id} todo={todo} isDone={false} />)
            )}
          </div>
          <button className="action-button add-todo-btn" onClick={openAddModal}>
            {t.todo.addBtn}
          </button>
        </div>

        <div className="todo-divider"><span>{t.todo.doneDivider}</span></div>

        {/* DONE */}
        <div
          className="todo-section done-section"
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, true)}
        >
          <div className="todo-list custom-scrollbar">
            {doneTodos.length === 0 ? (
              <p className="text-muted todo-empty">{t.todo.noDone}</p>
            ) : (
              doneTodos.map(todo => <TodoCard key={todo.id} todo={todo} isDone={true} />)
            )}
          </div>
        </div>
      </div>

      {/* MODAL */}
      {isModalOpen && createPortal(
        <div className="todo-modal-overlay" onClick={closeModal}>
          <div className="todo-modal" onClick={e => e.stopPropagation()}>
            <div className="todo-modal-header">
              <h3 className="todo-modal-title">{editingId ? t.todo.modalEdit : t.todo.modalNew}</h3>
              <button className="modal-close-btn" onClick={closeModal} aria-label={t.todo.close}>✕</button>
            </div>

            <div className="todo-modal-body">
              {/* Title */}
              <div className="form-group">
                <input
                  ref={inputRef}
                  type="text"
                  className="todo-input"
                  placeholder={t.todo.titlePlaceholder}
                  value={draftText}
                  maxLength={MAX_TITLE_LEN}
                  onChange={e => setDraftText(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
                <span className="char-count">{draftText.length}/{MAX_TITLE_LEN}</span>
              </div>

              {/* Description */}
              <div className="form-group">
                <textarea
                  className="todo-input todo-textarea"
                  placeholder={t.todo.descPlaceholder}
                  value={draftDesc}
                  maxLength={MAX_DESC_LEN}
                  rows={3}
                  onChange={e => setDraftDesc(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Escape') closeModal(); }}
                />
                <span className="char-count">{draftDesc.length}/{MAX_DESC_LEN}</span>
              </div>

              {/* Priority */}
              <div className="priority-row">
                {Object.entries(PRIORITY_CONFIG).map(([key, cfg]) => (
                  <button
                    key={key}
                    type="button"
                    className={`priority-btn ${draftPriority === key ? 'selected' : ''}`}
                    style={{ '--p-color': cfg.color }}
                    onClick={() => setDraftPriority(key)}
                  >
                    <span className="priority-dot" style={{ backgroundColor: cfg.dotColor }} />
                    <span>{cfg.label}</span>
                  </button>
                ))}
              </div>

              {/* Deadline */}
              <input
                type="date"
                className="todo-input"
                value={draftDeadline}
                onChange={e => setDraftDeadline(e.target.value)}
                onKeyDown={handleKeyDown}
              />
            </div>

            <div className="todo-modal-footer">
              {editingId ? (
                <button className="todo-btn-delete" onClick={handleDelete}>{t.todo.delete}</button>
              ) : (
                <div style={{ flex: 1 }} />
              )}
              <button className="todo-btn-save" onClick={handleSave}>{t.todo.save}</button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default TodoWidget;
