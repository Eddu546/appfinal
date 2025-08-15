import express from 'express';
import cors from 'cors';

import deputadosRouter from './routes/deputados.js';
import senadoresRouter from './routes/senadores.js';
import searchRouter from './routes/search.js';
import votacoesRouter from './routes/votacoes.js';
import kpisRouter from './routes/kpis.js';
import analyticsRouter from './routes/analytics.js';

const app = express();
const PORT = 8000;

app.use(cors());
app.use(express.json());

app.use('/api/deputados', deputadosRouter);
app.use('/api/senadores', senadoresRouter);
app.use('/api/search', searchRouter);
app.use('/api/votacoes', votacoesRouter);
app.use('/api/kpis', kpisRouter);
app.use('/api/analytics', analyticsRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Fiscaliza, MBL! API is running' });
});

app.listen(PORT, () => {
  console.log(`✅ Servidor rodando na porta ${PORT}`);
});