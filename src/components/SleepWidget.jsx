import React, { useState, useEffect, useMemo } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import './SleepWidget.css';

const toLocalYmd = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const formatDuration = (hoursDec, hLabel = 'ч', mLabel = 'м') => {
  if (hoursDec == null || Number.isNaN(hoursDec) || hoursDec <= 0) return '—';
  const totalMins = Math.round(hoursDec * 60);
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return m > 0 ? `${h}${hLabel} ${m}${mLabel}` : `${h}${hLabel}`;
};

const getDurationHours = (b, w) => {
  if (!b || !w) return 0;
  const [bH, bM] = b.split(':').map(Number);
  const [wH, wM] = w.split(':').map(Number);
  if ([bH, bM, wH, wM].some(Number.isNaN)) return 0;
  let diff = (wH * 60 + wM) - (bH * 60 + bM);
  if (diff < 0) diff += 24 * 60;
  return diff / 60;
};

const loadSleepHistory = () => {
  try {
    const raw = localStorage.getItem('sleep-history');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.dateId === 'string' && typeof item.duration === 'number')
      .sort((a, b) => a.dateId.localeCompare(b.dateId));
  } catch {
    return [];
  }
};

const loadLastTimes = () => {
  try {
    const raw = localStorage.getItem('sleep-last-times');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        bedtime: parsed?.bedtime || '23:00',
        wakeup: parsed?.wakeup || '07:00',
      };
    }
  } catch {}
  return { bedtime: '23:00', wakeup: '07:00' };
};

const generateGithubCalendar = (locale) => {
  const weeks = [];
  const monthLabels = [];
  let currentMonth = -1;

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 363);

  for (let w = 0; w < 52; w++) {
    const week = [];
    let isNewMonthInThisWeek = false;
    let labelMonth = '';

    for (let d = 0; d < 7; d++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + (w * 7 + d));
      const month = date.getMonth();

      if (month !== currentMonth) {
        currentMonth = month;
        if (!isNewMonthInThisWeek) {
          isNewMonthInThisWeek = true;
          labelMonth = date.toLocaleDateString(locale, { month: 'short' });
        }
      }

      week.push({
        dateId: toLocalYmd(date),
        title: date.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }),
      });
    }

    weeks.push(week);
    if (isNewMonthInThisWeek) {
      monthLabels.push({ weekIndex: w, label: labelMonth });
    }
  }

  return { weeks, monthLabels };
};

const SleepWidget = () => {
  const { formatDate, language, t, syncRevision, syncSection } = useAppContext();
  const locale = language === 'en' ? 'en-US' : 'ru-RU';

  const [period, setPeriod] = useState(7);
  const [sleepHistory, setSleepHistory] = useState(loadSleepHistory);
  const [offsetDays, setOffsetDays] = useState(0);
  const [draftByDate, setDraftByDate] = useState({});
  const [fallbackTimes, setFallbackTimes] = useState(loadLastTimes);

  useEffect(() => {
    if (syncRevision === 0) return;
    setSleepHistory(loadSleepHistory());
    setFallbackTimes(loadLastTimes());
    setDraftByDate({});
  }, [syncRevision]);

  const activeDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d;
  }, [offsetDays]);

  const activeDateId = toLocalYmd(activeDate);
  const activeDateTitle = formatDate(activeDate);

  const currentEntry = sleepHistory.find((item) => item.dateId === activeDateId);
  const bedtime = draftByDate[activeDateId]?.bedtime ?? currentEntry?.bedtime ?? fallbackTimes.bedtime;
  const wakeup = draftByDate[activeDateId]?.wakeup ?? currentEntry?.wakeup ?? fallbackTimes.wakeup;

  const durationHours = getDurationHours(bedtime, wakeup);
  const currentDurationFormatted = formatDuration(
    durationHours,
    t.sleep.hoursShort,
    t.sleep.minsShort
  );

  const commitSleepTime = (nextBedtime, nextWakeup) => {
    setDraftByDate((prev) => ({
      ...prev,
      [activeDateId]: { bedtime: nextBedtime, wakeup: nextWakeup },
    }));

    const nextDuration = getDurationHours(nextBedtime, nextWakeup);
    if (nextDuration <= 0) return;

    const lastTimes = { bedtime: nextBedtime, wakeup: nextWakeup };
    setFallbackTimes(lastTimes);
    localStorage.setItem('sleep-last-times', JSON.stringify(lastTimes));

    const filtered = sleepHistory.filter((item) => item.dateId !== activeDateId);
    const next = [
      ...filtered,
      {
        dateId: activeDateId,
        bedtime: nextBedtime,
        wakeup: nextWakeup,
        duration: nextDuration,
      },
    ].sort((a, b) => a.dateId.localeCompare(b.dateId));

    setSleepHistory(next);
    localStorage.setItem('sleep-history', JSON.stringify(next));
    syncSection('sleep', { history: next, lastTimes });
  };

  // Map sleepHistory by local dateId for O(1) lookup in chart & yearly grid
  const historyByDate = useMemo(() => {
    const map = new Map();
    for (const item of sleepHistory) {
      map.set(item.dateId, item);
    }
    return map;
  }, [sleepHistory]);

  // Build calendar-aligned bars for the selected period (7 / 14 / 30 days)
  const chartDays = useMemo(() => {
    const list = [];
    for (let i = period - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateId = toLocalYmd(d);
      const rec = historyByDate.get(dateId);
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      list.push({
        dateId,
        shortLabel: `${dd}.${mm}`,
        fullLabel: formatDate(d),
        duration: rec?.duration ?? 0,
        hasRecord: Boolean(rec),
      });
    }
    return list;
  }, [period, historyByDate, formatDate]);

  const recordedInPeriod = chartDays.filter((d) => d.hasRecord && d.duration > 0);
  const durations = recordedInPeriod.map((d) => d.duration);
  const avg = durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length : 0;
  const min = durations.length > 0 ? Math.min(...durations) : 0;
  const max = durations.length > 0 ? Math.max(...durations) : 0;

  const { weeks: githubWeeks, monthLabels: githubMonths } = useMemo(
    () => generateGithubCalendar(locale),
    [locale]
  );

  const labelStep = period === 7 ? 1 : period === 14 ? 2 : 5;

  return (
    <div className="sleep-dashboard">
      {/* 1. CHART SECTION */}
      <div className="sleep-section">
        <div className="sleep-section-header">
          <h3>{t.sleep.chartTitle}</h3>
          <div className="sleep-tabs">
            <button type="button" className={period === 7 ? 'active' : ''} onClick={() => setPeriod(7)}>{t.sleep.d7}</button>
            <button type="button" className={period === 14 ? 'active' : ''} onClick={() => setPeriod(14)}>{t.sleep.d14}</button>
            <button type="button" className={period === 30 ? 'active' : ''} onClick={() => setPeriod(30)}>{t.sleep.d30}</button>
          </div>
        </div>

        <div className="sleep-chart-container">
          {chartDays.map((d, i) => {
            const heightPct = d.hasRecord ? Math.min((d.duration / 11) * 100, 100) : 0;
            const showLabel = i % labelStep === 0 || i === chartDays.length - 1;
            const titleText = d.hasRecord
              ? `${d.fullLabel} — ${formatDuration(d.duration, t.sleep.hoursShort, t.sleep.minsShort)}`
              : d.fullLabel;
            return (
              <div key={d.dateId} className="chart-bar-wrap" title={titleText}>
                <div className={`chart-bar ${d.hasRecord ? 'has-data' : ''}`}>
                  <div className="chart-bar-fill" style={{ height: `${heightPct}%` }} />
                </div>
                <span className={`chart-bar-label ${showLabel ? '' : 'hidden-label'}`}>
                  {d.shortLabel}
                </span>
              </div>
            );
          })}
        </div>

        {recordedInPeriod.length === 0 ? (
          <p className="sleep-empty-hint">{t.sleep.noDataHint}</p>
        ) : (
          <div className="sleep-stats">
            <div className="stat-box">
              <span className="stat-label">{t.sleep.avg}</span>
              <span className="stat-val">{formatDuration(avg, t.sleep.hoursShort, t.sleep.minsShort)}</span>
            </div>
            <div className="stat-box">
              <span className="stat-label">{t.sleep.min}</span>
              <span className="stat-val">{formatDuration(min, t.sleep.hoursShort, t.sleep.minsShort)}</span>
            </div>
            <div className="stat-box">
              <span className="stat-label">{t.sleep.max}</span>
              <span className="stat-val">{formatDuration(max, t.sleep.hoursShort, t.sleep.minsShort)}</span>
            </div>
          </div>
        )}
      </div>

      <hr className="sleep-divider" />

      {/* 2. TODAY / SELECTED DAY INPUT */}
      <div className="sleep-section">
        <div className="sleep-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              type="button"
              className="sleep-nav-btn"
              onClick={() => setOffsetDays((d) => Math.max(-30, d - 1))}
              disabled={offsetDays <= -30}
              title={t.sleep.prevDay}
            >
              ‹
            </button>
            <h3 style={{ margin: 0, minWidth: '110px', textAlign: 'center', fontSize: '1.15rem' }}>{activeDateTitle}</h3>
            <button
              type="button"
              className="sleep-nav-btn"
              onClick={() => setOffsetDays((d) => Math.min(0, d + 1))}
              disabled={offsetDays >= 0}
              title={t.sleep.nextDay}
            >
              ›
            </button>
          </div>
          <span className="sleep-duration">
            {t.sleep.total} <strong>{currentDurationFormatted}</strong>
          </span>
        </div>

        <div className="sleep-cards" style={{ marginTop: '0.4rem' }}>
          <div className="sleep-card">
            <div className="sleep-card-icon" aria-hidden="true">
              <Moon size={18} strokeWidth={1.5} />
            </div>
            <div className="sleep-card-content">
              <span className="sleep-card-label">
                {t.sleep.bedtime} <span className="sleep-card-tag">{t.sleep.yesterdayTag}</span>
              </span>
              <input
                type="time"
                className="sleep-time-input"
                value={bedtime}
                onChange={(e) => commitSleepTime(e.target.value, wakeup)}
              />
            </div>
          </div>

          <div className="sleep-card">
            <div className="sleep-card-icon" aria-hidden="true">
              <Sun size={18} strokeWidth={1.5} />
            </div>
            <div className="sleep-card-content">
              <span className="sleep-card-label">
                {t.sleep.wakeup} <span className="sleep-card-tag">{t.sleep.todayTag}</span>
              </span>
              <input
                type="time"
                className="sleep-time-input"
                value={wakeup}
                onChange={(e) => commitSleepTime(bedtime, e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      <hr className="sleep-divider" />

      {/* 3. YEARLY CONTRIBUTION GRAPH */}
      <div className="sleep-section">
        <h3>{t.sleep.yearStats}</h3>
        <div className="github-grid-scroll">
          <div className="github-months-row">
            {githubMonths.map((m, i) => (
              <span key={i} className="github-month-label" style={{ left: `${m.weekIndex * 15}px` }}>
                {m.label}
              </span>
            ))}
          </div>
          <div className="github-grid">
            {githubWeeks.map((week, wIndex) => (
              <div key={wIndex} className="github-col">
                {week.map((day) => {
                  const recorded = historyByDate.get(day.dateId);
                  let cls = 'github-square';
                  if (recorded) {
                    if (recorded.duration < 6) cls += ' level-1';
                    else if (recorded.duration < 7.5) cls += ' level-2';
                    else if (recorded.duration < 9) cls += ' level-3';
                    else cls += ' level-4';
                  }

                  return (
                    <div
                      key={day.dateId}
                      className={cls}
                      title={`${day.title}${recorded ? ` — ${formatDuration(recorded.duration, t.sleep.hoursShort, t.sleep.minsShort)}` : ''}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SleepWidget;
