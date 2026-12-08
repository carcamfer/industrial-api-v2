import { Router } from 'express';
import { ISO9001_TOOLS, subscriptionClientConfig, toInlineJson } from '../data/subscriptionTools.js';

const router = Router();

function renderLanding (req, res) {
  res.render('isoLanding', {
    tools: ISO9001_TOOLS,
    subscriptionJson: toInlineJson({ ...subscriptionClientConfig(), tools: ISO9001_TOOLS })
  });
}

router.get('/', renderLanding);
// Redirect URI de Logto (registrarla en la consola de Logto). Renderiza la misma
// página; el script detecta /callback, completa el login y reanuda el flujo.
router.get('/callback', renderLanding);

export default router;
