import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { 
  getUsers, 
  getAuditLogs, 
  getReconciliationItems, 
  getConnectedServices, 
  executeProvisionAccessTool, 
  reconcileAllServicesTool 
} from './server/mcp.js';
import { vectorStore } from './server/rag.js';
import { processConversationalAccessIntent } from './server/gemini.js';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API 1: Healthcheck
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // API 2: Conversational Access Privilege Intent & MCP Orchestration
  app.post('/api/chat', async (req, res) => {
    try {
      const { prompt, history } = req.body;
      if (!prompt || typeof prompt !== 'string') {
        res.status(400).json({ error: 'Missing prompt parameter' });
        return;
      }

      const result = await processConversationalAccessIntent(prompt, history || []);
      res.json(result);
    } catch (error: any) {
      console.error('Error processing conversational access intent:', error);
      res.status(500).json({ error: error.message || 'Internal orchestrator error' });
    }
  });

  // API 3: Get Directory Users & Entitlements
  app.get('/api/users', (_req, res) => {
    res.json(getUsers());
  });

  // API 4: Get Corporate Access Policies
  app.get('/api/policies', (_req, res) => {
    const policies = vectorStore.getAllPolicies();
    const chunks = vectorStore.getVectorChunks();
    res.json({ policies, vectorChunkCount: chunks.length });
  });

  // API 5: Semantic Policy Vector Search
  app.post('/api/rag/search', (req, res) => {
    const { query, topK } = req.body;
    const matches = vectorStore.search(query || '', undefined, topK || 5);
    res.json({ matches });
  });

  // API 6: Get Immutable Audit Logs
  app.get('/api/audit-logs', (_req, res) => {
    res.json(getAuditLogs());
  });

  // API 7: Get Connected Services & Reconciliation Items
  app.get('/api/reconciliation', (_req, res) => {
    res.json({
      services: getConnectedServices(),
      items: getReconciliationItems(),
      driftDetectedCount: getReconciliationItems().filter(i => i.driftStatus !== 'IN_SYNC').length
    });
  });

  // API 8: Execute Provisioning / Confirmation
  app.post('/api/provision', (req, res) => {
    try {
      const { recommendationId, actor, customDuration, customJustification } = req.body;
      if (!recommendationId) {
        res.status(400).json({ error: 'Missing recommendationId' });
        return;
      }

      const result = executeProvisionAccessTool(
        recommendationId, 
        actor || 'Sara Chen (IT Admin)', 
        customDuration, 
        customJustification
      );
      res.json(result);
    } catch (error: any) {
      console.error('Error executing provision access:', error);
      res.status(500).json({ error: error.message || 'Failed to provision access' });
    }
  });

  // API 9: Auto-reconcile all drifted services
  app.post('/api/reconcile-fix', (_req, res) => {
    try {
      const result = reconcileAllServicesTool();
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to reconcile services' });
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Conversational Access Privilege Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
