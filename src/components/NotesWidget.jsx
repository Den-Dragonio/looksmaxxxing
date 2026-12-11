import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useAppContext } from '../context/AppContext';
import './NotesWidget.css';

const MAX_NOTE_LEN = 140;

const DEFAULT_NOTES = [
  "Пить 2 литра воды каждый день",
  "Не забывать про SPF перед выходом",
  "Тренировка ног во вторник и пятницу",
  "Купить новый увлажняющий крем",
];

function loadNotes() {
  try {
    const raw = localStorage.getItem('notes-list');
    if (raw) {
      const p = JSON.parse(raw);
      if (Array.isArray(p) && p.length > 0) return p;
    }
  } catch {}
  return [...DEFAULT_NOTES];
}

const NotesWidget = () => {
  const { showToast, t, syncRevision, syncSection } = useAppContext();
  const [notes, setNotes]           = useState(loadNotes);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [transKey, setTransKey]     = useState(0);   // forces animation replay
  const [dir, setDir]               = useState('right'); // 'right' = next, 'left' = prev
  const [showModal, setShowModal]   = useState(false);
  const [editNotes, setEditNotes]   = useState([]);

  const timerRef   = useRef(null);
  const timeoutRef = useRef(null);

  // Persist locally on changes & reload on cloud sync
  useEffect(() => {
    localStorage.setItem('notes-list', JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    if (syncRevision === 0) return;
    setNotes(loadNotes());
  }, [syncRevision]);

  // Clamp index when list shrinks
  useEffect(() => {
    if (currentIndex >= notes.length && notes.length > 0)
      setCurrentIndex(notes.length - 1);
  }, [notes.length]);

  // Core navigation — triggers directional slide animation
  const goTo = useCallback((nextIndex, direction) => {
    setDir(direction);
    setCurrentIndex(nextIndex);
    setTransKey(k => k + 1);  // new key → element remounts → animation restarts
  }, []);

  const nextNote = useCallback(() => {
    if (notes.length === 0) return;
    goTo((currentIndex + 1) % notes.length, 'right');
  }, [currentIndex, notes.length, goTo]);

  const prevNote = useCallback(() => {
    if (notes.length === 0) return;
    goTo((currentIndex - 1 + notes.length) % notes.length, 'left');
  }, [currentIndex, notes.length, goTo]);

  // Auto-scroll: 5s first, then every 10s — restarts on mount/return
  const startAutoScroll = useCallback(() => {
    clearTimeout(timeoutRef.current);
    clearInterval(timerRef.current);
    timeoutRef.current = setTimeout(() => {
      nextNote();
      timerRef.current = setInterval(nextNote, 10000);
    }, 5000);
  }, [nextNote]);

  useEffect(() => {
    startAutoScroll();
    return () => {
      clearTimeout(timeoutRef.current);
      clearInterval(timerRef.current);
    };
  }, [startAutoScroll]);

  // Escape key closes modal
  useEffect(() => {
    if (!showModal) return;
    const onKey = (e) => { if (e.key === 'Escape') closeModal(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showModal, editNotes]);

  const handlePrev = () => { prevNote(); startAutoScroll(); };
  const handleNext = () => { nextNote(); startAutoScroll(); };

  // Modal helpers
  const openModal  = () => { setEditNotes([...notes]); setShowModal(true); };
  const closeModal = () => {
    const cleaned = editNotes.map(n => n.slice(0, MAX_NOTE_LEN)).filter(n => n.trim() !== '');
    setNotes(cleaned);
    localStorage.setItem('notes-list', JSON.stringify(cleaned));
    syncSection('notes', { items: cleaned });
    setShowModal(false);
  };

  const updateEditNote = (i, val) =>
    setEditNotes(prev => prev.map((n, idx) => idx === i ? val.slice(0, MAX_NOTE_LEN) : n));
  const deleteEditNote = (i) =>
    setEditNotes(prev => prev.filter((_, idx) => idx !== i));
  const addEditNote    = () => {
    setEditNotes(prev => [...prev, '']);
    showToast(t.notes.addedToast);
  };

  return (
    <div className="notes-container">
      <h3 className="notes-title">{t.notes.title}</h3>

      <div className="notes-box">
        <button type="button" className="nav-arrow" onClick={handlePrev} aria-label="Previous note">
          <svg width="16" height="26" viewBox="0 0 16 26" fill="none" aria-hidden="true">
            <path d="M11 2 L5.5 13 L11 24" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <div className="notes-content">
          {notes.length > 0 ? (
            notes.map((note, idx) => {
              const isActive = idx === currentIndex;
              return (
                <p
                  key={isActive ? `${idx}-${transKey}` : idx}
                  className={`notes-text ${isActive ? `active slide-${dir}` : ''}`}
                >
                  {note}
                </p>
              );
            })
          ) : (
            <p className="notes-empty">{t.notes.empty}</p>
          )}
        </div>

        <button type="button" className="nav-arrow" onClick={handleNext} aria-label="Next note">
          <svg width="16" height="26" viewBox="0 0 16 26" fill="none" aria-hidden="true">
            <path d="M5 2 L10.5 13 L5 24" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
        <button className="notes-edit-btn" onClick={openModal}>{t.notes.edit}</button>
      </div>

      {/* ── Edit Modal ── */}
      {showModal && createPortal(
        <div className="notes-modal-overlay" onClick={closeModal}>
          <div className="notes-modal" onClick={e => e.stopPropagation()}>
            <div className="notes-modal-header">
              <h3 className="notes-modal-title">{t.notes.modalTitle}</h3>
              <button className="modal-close-btn" onClick={closeModal} aria-label={t.todo.close}>✕</button>
            </div>
            <p className="notes-modal-sub">{t.notes.modalSub}</p>

            <ul className="notes-modal-list">
              {editNotes.map((note, i) => (
                <li key={i} className="notes-modal-row">
                  <span className="notes-modal-bullet">•</span>
                  <input
                    className="notes-modal-input"
                    value={note}
                    maxLength={MAX_NOTE_LEN}
                    onChange={e => updateEditNote(i, e.target.value)}
                    placeholder={t.notes.placeholder}
                    autoFocus={note === '' && i === editNotes.length - 1}
                  />
                  <span className="notes-char-count">{note.length}/{MAX_NOTE_LEN}</span>
                  <button
                    className="notes-modal-delete"
                    onClick={() => deleteEditNote(i)}
                    title={t.notes.delete}
                  >✕</button>
                </li>
              ))}
            </ul>

            <button className="notes-modal-add" onClick={addEditNote}>
              {t.notes.add}
            </button>
            <button className="notes-modal-done" onClick={closeModal}>
              {t.notes.done}
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default NotesWidget;
