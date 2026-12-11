import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useAppContext } from '../context/AppContext';
import './RoutineWidget.css';

// Initial data for different categories
const INITIAL_DATA = {
  hair: [
    { id: '1', title: 'Миноксидил', description: 'Наносить 2 раза в день на чистую кожу головы (утром и вечером). Втирать массажными движениями.', freq: 'daily', history: {} },
    { id: '2', title: 'Дермароллер', description: 'Использовать 1 раз в неделю. После применения не наносить миноксидил в течение 12 часов.', freq: 'weekly', history: {} }
  ],
  face: [
    { id: '1', title: 'Утренний уход', description: 'Умывалка (Cleanser) → Увлажняющий крем → SPF защита.', freq: 'daily', history: {} },
    { id: '2', title: 'Вечерний уход', description: 'Умывалка → Третиноин (горошина) → Увлажняющий крем.', freq: 'daily', history: {} }
  ],
  body: [
    { id: '1', title: 'Спортзал (Gym)', description: '3 раза в неделю (Понедельник, Среда, Пятница). Фулбади тренировки с акцентом на прогрессивную перегрузку.', freq: 'weekly', history: {} },
    { id: '2', title: 'Диета', description: 'Профицит калорий (+300 к норме). 1.5г-2г белка на 1 кг массы тела. Креатин 5г каждый день.', freq: 'daily', history: {} }
  ]
};

const generatePast14Days = () => {
  const dates = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    
    // Format YYYY-MM-DD for storage key
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const key = `${yyyy}-${mm}-${dd}`;
    
    // Format DD.MM for display
    const display = `${dd}.${mm}`;
    
    dates.push({ key, display });
  }
  return dates;
};

const DATES = generatePast14Days();
const TODAY_KEY = DATES[DATES.length - 1].key;

const RoutineWidget = ({ category }) => {
  const { showToast, t, syncRevision, syncRoutines } = useAppContext();
  const FREQ_LABELS = t.routines.freq;
  const storageKey = `routine-${category}`;

  const readStoredRoutines = () => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return INITIAL_DATA[category] || [];
  };

  const [routines, setRoutines] = useState(readStoredRoutines);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  
  // Form state
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [freq, setFreq] = useState('daily');

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(routines));
  }, [routines, storageKey]);

  useEffect(() => {
    if (syncRevision === 0) return;
    setRoutines(readStoredRoutines());
  }, [syncRevision, storageKey]);

  const updateRoutinesAndSync = (updater) => {
    const next = typeof updater === 'function' ? updater(routines) : updater;
    setRoutines(next);
    localStorage.setItem(storageKey, JSON.stringify(next));
    syncRoutines();
  };

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') closeModal(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  const toggleDay = (routineId, dateKey) => {
    updateRoutinesAndSync(prev => prev.map(r => {
      if (r.id !== routineId) return r;
      const newHistory = { ...r.history };
      newHistory[dateKey] = !newHistory[dateKey];
      return { ...r, history: newHistory };
    }));
  };

  const openModal = (routine = null) => {
    if (routine) {
      setEditingId(routine.id);
      setTitle(routine.title);
      setDesc(routine.description);
      setFreq(routine.freq);
    } else {
      setEditingId(null);
      setTitle('');
      setDesc('');
      setFreq('daily');
    }
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
  };

  const saveRoutine = () => {
    if (!title.trim()) return;
    
    if (editingId) {
      updateRoutinesAndSync(prev => prev.map(r => 
        r.id === editingId ? { ...r, title, description: desc, freq } : r
      ));
      showToast(t.routines.updatedToast);
    } else {
      updateRoutinesAndSync(prev => [...prev, {
        id: Date.now().toString(),
        title,
        description: desc,
        freq,
        history: {}
      }]);
      showToast(t.routines.addedToast);
    }
    closeModal();
  };

  const deleteRoutine = (id) => {
    updateRoutinesAndSync(prev => prev.filter(r => r.id !== id));
    showToast(t.routines.deletedToast);
    closeModal();
  };

  return (
    <div className="routine-widget">
      <h2>{t.routines.title}</h2>
      
      <div className="routine-list">
        {routines.map(routine => (
          <div key={routine.id} className="routine-item">
            <div className="routine-header">
              <h4>{routine.title}</h4>
              <button className="routine-edit-btn" onClick={() => openModal(routine)}>{t.routines.edit}</button>
            </div>
            <p className="routine-desc">{routine.description}</p>
            
            <div className="routine-tracker">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <span className="routine-freq-badge" style={{ marginBottom: 0 }}>
                  {FREQ_LABELS[routine.freq]}
                </span>
                <button 
                  className={`routine-today-btn ${routine.history[TODAY_KEY] ? 'done' : ''}`}
                  onClick={() => toggleDay(routine.id, TODAY_KEY)}
                >
                  {routine.history[TODAY_KEY] ? t.routines.doneToday : t.routines.markToday}
                </button>
              </div>

              {routine.freq === 'custom' && (
                <div className="routine-tracker-grid">
                  {DATES.map((d, i) => {
                    const isDone = routine.history[d.key];
                    return (
                      <div key={i} className="routine-day-col">
                        <div 
                          className={`routine-square ${isDone ? 'done' : ''}`}
                          onClick={() => toggleDay(routine.id, d.key)}
                        >
                          {isDone && <span className="checkmark">✓</span>}
                        </div>
                        <span className="routine-date">{d.display}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <button className="routine-add-btn" onClick={() => openModal(null)}>
        {t.routines.addBtn}
      </button>

      {/* Modal */}
      {modalOpen && createPortal(
        <div className="rw-modal-overlay" onClick={closeModal}>
          <div className="rw-modal" onClick={e => e.stopPropagation()}>
            <div className="rw-modal-header">
              <h3 className="rw-modal-title">{editingId ? t.routines.modalEdit : t.routines.modalNew}</h3>
              <button className="modal-close-btn" onClick={closeModal}>✕</button>
            </div>
            
            <div className="rw-modal-body">
              <div className="form-group">
                <label>{t.routines.fieldTitle}</label>
                <input 
                  type="text" 
                  value={title} 
                  onChange={e => setTitle(e.target.value)} 
                  onKeyDown={e => e.key === 'Enter' && saveRoutine()}
                  placeholder={t.routines.titlePlaceholder}
                />
              </div>
              
              <div className="form-group">
                <label>{t.routines.fieldDesc}</label>
                <textarea 
                  value={desc} 
                  onChange={e => setDesc(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      saveRoutine();
                    }
                  }}
                  placeholder={t.routines.descPlaceholder}
                  rows={3}
                />
              </div>
              
              <div className="form-group">
                <label>{t.routines.fieldFreq}</label>
                <select value={freq} onChange={e => setFreq(e.target.value)} className="rw-select">
                  <option value="daily">{t.routines.freq.daily}</option>
                  <option value="weekly">{t.routines.freq.weekly}</option>
                  <option value="biweekly">{t.routines.freq.biweekly}</option>
                  <option value="custom">{t.routines.freq.custom}</option>
                </select>
              </div>
            </div>

            <div className="rw-modal-footer">
              {editingId && (
                <button className="rw-btn-delete" onClick={() => deleteRoutine(editingId)}>
                  {t.routines.delete}
                </button>
              )}
              <div style={{flex: 1}}></div>
              <button className="rw-btn-save" onClick={saveRoutine}>
                {t.routines.save}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default RoutineWidget;
