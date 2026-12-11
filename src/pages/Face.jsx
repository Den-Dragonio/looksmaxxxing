import React from 'react';
import { useAppContext } from '../context/AppContext';
import PurchasesManager from '../components/PurchasesManager';
import RoutineWidget from '../components/RoutineWidget';

const Face = () => {
  const { t } = useAppContext();

  return (
    <div className="page-container">
      <header className="page-header">
        <h1>{t.pages.face.title}</h1>
        <p className="text-muted">{t.pages.face.sub}</p>
      </header>
      
      <div className="dashboard-content" style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1.5rem', alignItems: 'start', flex: 1, minHeight: 0 }}>
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'hidden' }}>
          <PurchasesManager category="face" />
        </div>

        <div className="glass-panel" style={{ padding: 0, background: 'none', border: 'none', boxShadow: 'none', height: '100%', overflowY: 'auto' }}>
          <RoutineWidget category="face" />
        </div>
      </div>
    </div>
  );
};

export default Face;
