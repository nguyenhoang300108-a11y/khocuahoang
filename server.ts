import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  analyzeDrugInteractions,
  askClinicalPharmacist,
  suggestDrugsFromRxNorm,
} from './server/pharmacologyService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/drugs/suggest', async (req, res) => {
  try {
    const query = typeof req.query.q === 'string' ? req.query.q : '';
    if (query.trim().length < 2) {
      res.json({ suggestions: [] });
      return;
    }
    const suggestions = await suggestDrugsFromRxNorm(query);
    res.json({ suggestions });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Lỗi tra cứu gợi ý thuốc.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/analyze', async (req, res) => {
  try {
    const body = req.body as {
      drugs?: unknown;
      patientContext?: unknown;
    };

    if (!Array.isArray(body.drugs)) {
      res.status(400).json({ error: 'Vui lòng cung cấp danh sách thuốc hợp lệ.' });
      return;
    }

    const drugs = body.drugs
      .filter((d): d is string => typeof d === 'string')
      .map((d) => d.trim())
      .filter((d) => d.length > 0)
      .slice(0, 20);

    if (drugs.length < 2) {
      res.status(400).json({
        error: 'Vui lòng nhập ít nhất 2 loại thuốc để kiểm tra tương tác thuốc.',
      });
      return;
    }

    const patientContext =
      typeof body.patientContext === 'string' && body.patientContext.trim().length > 0
        ? body.patientContext.trim().slice(0, 400)
        : null;

    const result = await analyzeDrugInteractions(drugs, patientContext);
    res.json(result);
  } catch (error) {
    console.error('Error in /api/analyze:', error);
    const status =
      error && typeof error === 'object' && 'status' in error && typeof error.status === 'number'
        ? error.status
        : 500;
    const message =
      error instanceof Error
        ? error.message
        : 'Không thể hoàn tất phân tích tương tác thuốc. Vui lòng thử lại.';
    res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
  }
});

app.post('/api/ask-pharmacist', async (req, res) => {
  try {
    const body = req.body as {
      question?: unknown;
      drugs?: unknown;
      patientContext?: unknown;
      analysisSummary?: unknown;
    };

    const question = typeof body.question === 'string' ? body.question.trim() : '';
    if (!question || question.length < 3) {
      res.status(400).json({ error: 'Vui lòng nhập câu hỏi chuyên môn hợp lệ.' });
      return;
    }

    const drugs = Array.isArray(body.drugs)
      ? body.drugs.filter((d): d is string => typeof d === 'string' && d.trim().length > 0)
      : [];

    const patientContext =
      typeof body.patientContext === 'string' && body.patientContext.trim().length > 0
        ? body.patientContext.trim()
        : null;
    const analysisSummary =
      typeof body.analysisSummary === 'string' && body.analysisSummary.trim().length > 0
        ? body.analysisSummary.trim()
        : null;

    const response = await askClinicalPharmacist(
      question.slice(0, 500),
      drugs.slice(0, 20),
      patientContext,
      analysisSummary
    );
    res.json(response);
  } catch (error) {
    console.error('Error in /api/ask-pharmacist:', error);
    const message =
      error instanceof Error
        ? error.message
        : 'Không thể kết nối tới Trợ lý Dược sĩ lâm sàng.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  const distPath = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distPath);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();
