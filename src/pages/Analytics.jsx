import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import './Analytics.css';

const Analytics = () => {
  const { t } = useAppContext();
  const [period, setPeriod] = useState('day');

  return (
    <div className="page-container">
      <header className="page-header flex-header">
        <div>
          <h1>{t.pages.analytics.title}</h1>
          <p className="text-muted">{t.pages.analytics.sub}</p>
        </div>
        <div className="period-toggle glass-panel">
          <button type="button" className={`toggle-btn ${period === 'day' ? 'active' : ''}`} onClick={() => setPeriod('day')}>{t.analytics.day}</button>
          <button type="button" className={`toggle-btn ${period === 'month' ? 'active' : ''}`} onClick={() => setPeriod('month')}>{t.analytics.month}</button>
        </div>
      </header>

      <div className="content-grid">
        <div className="glass-panel p-6">
          <h2>{t.analytics.nutritionTitle}</h2>
          <ul className="mt-2 text-muted" style={{ paddingLeft: '1.25rem' }}>
            {(period === 'day' ? t.analytics.dayNutrition : t.analytics.monthNutrition).map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>

        <div className="glass-panel p-6">
          <h2>{t.analytics.financeTitle}</h2>
          {period === 'day' ? (
            <div className="mt-2 text-muted">
              <p>{t.analytics.spentToday} <strong style={{ color: 'var(--text-primary)' }}>15.00 EUR</strong></p>
              <br />
              {t.analytics.dayFinance.map((line, i) => <p key={i}>{line}</p>)}
            </div>
          ) : (
            <div className="mt-2 text-muted">
              <p>{t.analytics.spentMonth} <strong style={{ color: 'var(--text-primary)' }}>120.50 EUR</strong></p>
              <br />
              {t.analytics.monthFinance.map((line, i) => <p key={i}>{line}</p>)}
            </div>
          )}
        </div>

        <div className="glass-panel p-6">
          <h2>{t.analytics.habitsTitle}</h2>
          <div className="mt-2 text-muted">
            <p>{period === 'day' ? t.analytics.dayHabits : t.analytics.monthHabits}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
