// Catálogo de herramientas SaaS del paquete ISO 9001 que se pueden contratar
// desde /integracion-iso. La `key` es también el subdominio: <key>.orcalabs.mx
export const ISO9001_TOOLS = [
  { key: 'cpa', title: 'Comparar Planificado vs Real', clause: 'ISO 9.1.1', description: 'Compara el plan contra lo ejecutado por periodo y publica la varianza.' },
  { key: 'tpp', title: 'Rastrear Progreso de Proyectos', clause: 'ISO 6.2', description: 'Monitorea el avance de proyectos industriales, hitos cumplidos y recursos utilizados.' },
  { key: 'gk', title: 'Generar KPIs', clause: 'ISO 9.1.1', description: 'Calcula y consolida KPIs operativos, financieros y de calidad en un reporte unificado.' },
  { key: 'dba', title: 'Detectar Anomalías de Negocio', clause: 'ISO 9.1.3', description: 'Detecta patrones inusuales en métricas de negocio: ventas, márgenes, inventario y costos.' },
  { key: 'af', title: 'Automatizar Seguimientos', clause: 'ISO 10.2', description: 'Agenda y da seguimiento a acciones derivadas de 8D, proyectos en riesgo y pedidos sin surtir.' },
  { key: 'ipq', title: 'Inspeccionar Calidad de Producto', clause: 'ISO 8.6', description: 'Inspección visual de producto: clasifica la pieza y publica DEFECT_FOUND.' },
  { key: 'mdr', title: 'Gestionar Registro de Dispositivos', clause: 'ISO 7.1.5', description: 'Inventario de equipos de medición, plan de calibración y trazabilidad.' },
  { key: 'rap', title: 'Analizar Modos de Falla (FMEA/RCM)', clause: 'ISO 6.1', description: 'Calcula RPN por modo de falla (AIAG FMEA-4) y la estrategia del árbol de decisión RCM; publica FMEA_CRITICAL_FOUND.' },
  { key: 'ccc', title: 'Calcular Cartas de Control SPC', clause: 'ISO 9.1.3', description: 'Genera cartas de control Xbar-R, Xbar-S, I-MR y p/np para monitoreo estadístico de proceso en tiempo real.' },
  { key: 'rdp', title: 'Detectar Señales Fuera de Control', clause: 'ISO 9.1.3', description: 'Aplica las reglas de detección sobre los puntos de la carta y publica OUT_OF_CONTROL_DETECTED.' },
  { key: 'mnc', title: 'Gestionar No Conformidades', clause: 'ISO 8.7 / 10.2', description: 'Libro de no conformidades, disposiciones y acción correctiva.' },
  { key: 'g8r', title: 'Generar Reporte 8D', clause: 'ISO 10.2', description: 'Genera reporte 8D estructurado con equipo, descripción, contención, causa raíz (5 Whys/Ishikawa), acción correctiva y verificación.' },
  { key: 'ccp', title: 'Calcular Cpk y Ppk', clause: 'ISO 9.1.3', description: 'Calcula índices de capacidad de proceso Cp, Cpk (corto plazo) y Pp, Ppk (largo plazo) con histograma de distribución.' },
  { key: 'mps', title: 'Gestionar Especificaciones de Producto', clause: 'ISO 7.5', description: 'Especificaciones de producto versionadas y aprobadas, con características CTQ.' },
  { key: 'rma', title: 'Ejecutar Análisis de Sistema de Medición (MSA)', clause: 'ISO 7.1.5.2', description: 'Ejecuta estudios Gage R&R, linealidad y sesgo para validar que los sistemas de medición son adecuados para el proceso.' },
  { key: 'cqm', title: 'Recolectar Mediciones de Calidad', clause: 'ISO 8.5.1', description: 'Captura mediciones dimensionales y de atributos directamente de instrumentos de medición (CMM, calibres, visión) en la línea.' }
].map((t) => ({ ...t, subdomain: `${t.key}.orcalabs.mx` }));

// Config pública que se inyecta en el navegador (nada secreto: el SPA de Logto
// usa PKCE, el App ID es público).
export function subscriptionClientConfig () {
  return {
    logtoEndpoint: process.env.LOGTO_ENDPOINT || '',
    logtoAppId: process.env.LOGTO_APP_ID || '',
    apiResource: process.env.LOGTO_API_RESOURCE || '',
    checkoutUrl: process.env.CHECKOUT_API_URL || 'https://api-central.orcalabs.mx/api/v1/checkout'
  };
}

// Serializa a JSON seguro para incrustar dentro de <script>.
export function toInlineJson (value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}
