import 'dotenv/config.js';
import express from 'express';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';
import { ensureSchema } from './db/migrate.js';
import eventsRouter from './routes/eventsRoutes.js';
import dashboardRouter from './routes/dashboardRoutes.js';
import auditRouter from './routes/auditRoutes.js';
import isoLandingRouter from './routes/isoLandingRoutes.js';
import chatRouter from './routes/chatRoutes.js';
import agentesRouter from './routes/agentesRoutes.js';
import { ISO9001_TOOLS, toInlineJson } from './data/subscriptionTools.js';

const app = express();

const PORT = process.env.PORT || 3000;
const LOG_LEVEL = process.env.LOG_LEVEL || 'dev';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'pug');
app.use('/public', express.static(path.join(__dirname, 'public')));
app.use(express.json({ limit: '1mb' }));
app.use(morgan(LOG_LEVEL));

// API routes
app.use('/api/v1/events', eventsRouter);
app.use('/api/v1', chatRouter);
app.get('/api/v1/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// View routes
app.get('/', (req, res) => {
  res.render('home');
});
app.use('/dashboard', dashboardRouter);
app.use('/audit-report', auditRouter);
app.use('/integracion-iso', isoLandingRouter);
app.get('/servicios-software/presentacion', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/presentacion_industrial.html'));
});
app.use('/agentes', agentesRouter);
app.get('/suscripcion-exitosa', (req, res) => {
  res.render('suscripcionExitosa', { toolsJson: toInlineJson(ISO9001_TOOLS) });
});

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON format' });
  }
  console.error('Unhandled error:', err);
  if (req.headers.accept && req.headers.accept.includes('text/html')) {
    return res.status(err.status || 500).render('error', { error: err });
  }
  return res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error'
  });
});

// Verifica el esquema (columnas de cadena causal) y arranca. La migración es
// no fatal: si falla, la API arranca igual para no tumbar el sitio.
ensureSchema().finally(() => {
  app.listen(PORT, () => {
    console.log(`Expo Programador · Plataforma Industrial running on http://localhost:${PORT}`);
  });
});

export default app;
