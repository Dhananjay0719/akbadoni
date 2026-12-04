// Case diary API. Mounted under /api/admin/diary, behind requireAdmin + requireOwner.

import express from 'express';
import { diary } from './index.js';
import { DiaryError } from './model.js';
import { diaryPdf } from './pdf.js';
import { settings } from '../store.js';
import { daysBetween, isDate, todayIST } from '../../shared/diary.js';

export const diaryRouter = express.Router();

const dateParam = (v, fallback) => (isDate(v) ? v : fallback);
const SORTS = {
  court: (a, b) => a.court.localeCompare(b.court) || a.position - b.position,
  stage: (a, b) => a.stage.localeCompare(b.stage) || a.position - b.position,
};

export function sortRows(rows, sort) {
  return SORTS[sort] ? [...rows].sort(SORTS[sort]) : rows;
}

diaryRouter.get('/meta', async (req, res) => {
  const today = todayIST();
  const [stages, courts, overview] = await Promise.all([diary.stages(), diary.courts(), diary.overview(today)]);
  res.json({ today, stages, courts, overview });
});

diaryRouter.get('/day/:date', async (req, res) => {
  if (!isDate(req.params.date)) return res.status(400).json({ error: 'Not a valid date.' });
  res.json({ date: req.params.date, rows: await diary.day(req.params.date) });
});

// Counts for the calendar; `detail=1` adds the first few cases of each day.
diaryRouter.get('/range', async (req, res) => {
  const { from, to } = req.query;
  if (!isDate(from) || !isDate(to) || to < from || daysBetween(from, to) > 400) return res.status(400).json({ error: 'Not a valid range.' });
  res.json({ from, to, days: await diary.range(from, to, req.query.detail === '1') });
});

diaryRouter.get('/pending', async (req, res) => res.json(await diary.pending(todayIST())));
diaryRouter.get('/search', async (req, res) => res.json(await diary.search(String(req.query.q || ''), todayIST())));
diaryRouter.get('/case/:caseId', async (req, res) => res.json(await diary.history(String(req.params.caseId))));

diaryRouter.post('/entries', async (req, res) => res.status(201).json(await diary.create(req.body)));
diaryRouter.patch('/entries/:id', async (req, res) => res.json(await diary.update(req.params.id, req.body, { today: todayIST() })));
diaryRouter.delete('/entries/:id', async (req, res) => res.json(await diary.remove(req.params.id, req.query.scope === 'case' ? 'case' : 'entry')));

diaryRouter.put('/stages', async (req, res) => res.json(await diary.setStages(req.body?.stages)));

diaryRouter.get('/pdf', async (req, res) => {
  const date = dateParam(req.query.date, todayIST());
  const [rows, s] = await Promise.all([diary.day(date), settings.get()]);
  const pdf = await diaryPdf({ date, rows: sortRows(rows, req.query.sort), settings: s, lang: req.query.lang === 'hi' ? 'hi' : 'en' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Length', pdf.length);
  res.setHeader('Content-Disposition', `${req.query.download ? 'attachment' : 'inline'}; filename="Case-Diary-${date}.pdf"`);
  res.end(pdf);
});

diaryRouter.use((err, req, res, next) => {
  if (err instanceof DiaryError) {
    return res.status(err.status).json({ error: err.message, code: err.code || undefined, fields: err.fields || undefined, details: err.details || undefined });
  }
  next(err);
});

