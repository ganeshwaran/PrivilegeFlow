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
import { processConversationalAccessIntent } from './server/gemini.js';
import { tenantManager } from './server/tenants.js';
import {
  pdpDeletePolicy,
  pdpSavePolicy,
  pepEvaluateRuntimeRequest,
  pipGetPolicyByCode,
  pipQueryPolicies,
  pipResolveSubject
} from './server/policyEngine.js';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Helper to resolve tenantId safely
  const resolveTenantId = (req: express.Request): string => {
    return (
      req.params.tenantId ||
      (req.headers['x-tenant-id'] as string) ||
      (req.query.tenantId as string) ||
      req.body?.tenantId ||
      tenantManager.getDefaultTenantId()
    );
  };

  // 1. Healthcheck
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // 2. Multi-Tenant Customer Registry
  app.get('/api/tenants', (_req, res) => {
    res.json({ tenants: tenantManager.listTenants() });
  });

  app.post('/api/tenants', (req, res) => {
    try {
      const { name, industry, primaryDomain, tier, adminName, adminEmail, adminRole, complianceFrameworks, enforcementMode, seedStarterPolicy } = req.body;
      if (!name || !adminName || !adminEmail) {
        res.status(400).json({ error: 'Customer name, adminName, and adminEmail are required.' });
        return;
      }
      const created = tenantManager.createCustomerTenant({
        name,
        industry: industry || 'Enterprise Technology',
        primaryDomain: primaryDomain || `${name.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
        tier,
        adminName,
        adminEmail,
        adminRole,
        complianceFrameworks: complianceFrameworks || ['SOC2-Type2'],
        enforcementMode,
        seedStarterPolicy
      });
      res.status(201).json({ tenant: created });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Failed to create tenant' });
    }
  });

  app.post('/api/tenants/:tenantId/pep/rotate-key', (req, res) => {
    try {
      const newKey = tenantManager.rotateTenantPepKey(req.params.tenantId);
      res.json({ tenantId: req.params.tenantId, apiKey: newKey });
    } catch (error: any) {
      res.status(404).json({ error: error.message });
    }
  });

  app.patch('/api/tenants/:tenantId/pep/mode', (req, res) => {
    try {
      const { mode } = req.body;
      if (mode !== 'ENFORCE' && mode !== 'PERMISSIVE_AUDIT') {
        res.status(400).json({ error: 'Invalid mode. Must be ENFORCE or PERMISSIVE_AUDIT' });
        return;
      }
      const updated = tenantManager.updateTenantPepMode(req.params.tenantId, mode);
      res.json({ tenant: updated });
    } catch (error: any) {
      res.status(404).json({ error: error.message });
    }
  });

  // 3. Tenant-Isolated Conversational Privilege Intent & MCP Orchestration
  app.post('/api/tenants/:tenantId/chat', async (req, res) => {
    try {
      const { prompt, history } = req.body;
      if (!prompt || typeof prompt !== 'string') {
        res.status(400).json({ error: 'Missing prompt parameter' });
        return;
      }
      const result = await processConversationalAccessIntent(req.params.tenantId, prompt, history || []);
      res.json(result);
    } catch (error: any) {
      console.error('Error processing conversational access intent:', error);
      res.status(500).json({ error: error.message || 'Internal orchestrator error' });
    }
  });

  // Backwards-compatible chat endpoint
  app.post('/api/chat', async (req, res) => {
    try {
      const tenantId = resolveTenantId(req);
      const { prompt, history } = req.body;
      if (!prompt || typeof prompt !== 'string') {
        res.status(400).json({ error: 'Missing prompt parameter' });
        return;
      }
      const result = await processConversationalAccessIntent(tenantId, prompt, history || []);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Internal orchestrator error' });
    }
  });

  // 4. Tenant-Isolated Directory Identities
  app.get('/api/tenants/:tenantId/users', (req, res) => {
    try {
      res.json(getUsers(req.params.tenantId));
    } catch (error: any) {
      res.status(404).json({ error: error.message });
    }
  });

  app.post('/api/tenants/:tenantId/users', (req, res) => {
    try {
      const tenant = tenantManager.getTenant(req.params.tenantId);
      if (!tenant) {
        res.status(404).json({ error: 'Tenant not found' });
        return;
      }
      const { name, email, department, title, securityClearance, manager } = req.body;
      if (!name || !email) {
        res.status(400).json({ error: 'name and email are required' });
        return;
      }
      const newUser = {
        id: `usr-${tenant.config.slug}-${Date.now().toString().slice(-5)}`,
        tenantId: tenant.config.id,
        name: name.trim(),
        email: email.trim(),
        department: department || 'Engineering',
        title: title || 'Specialist',
        manager: manager || tenant.config.adminActor.name,
        securityClearance: securityClearance || 'Confidential',
        avatar: '',
        status: 'ACTIVE' as const,
        currentRoles: [`${department || 'Engineering'} Member`],
        activeEntitlements: [],
        riskScore: 15
      };
      tenant.users.push(newUser);
      tenantManager.persist();
      res.status(201).json({ user: newUser });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // 5. Tenant PDP (Policy Definition Point) CRUD & RAG Vector Index
  app.get('/api/tenants/:tenantId/pdp/policies', (req, res) => {
    try {
      const tenant = tenantManager.getTenant(req.params.tenantId);
      if (!tenant) {
        res.status(404).json({ error: 'Tenant not found' });
        return;
      }
      const policies = tenant.vectorStore.getAllPolicies();
      const chunks = tenant.vectorStore.getVectorChunks();
      res.json({
        tenantId: tenant.config.id,
        policies,
        vectorChunkCount: chunks.length
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/tenants/:tenantId/pdp/policies', (req, res) => {
    try {
      const { code, title, description } = req.body;
      if (!code || !title || !description) {
        res.status(400).json({ error: 'Policy code, title, and description are required.' });
        return;
      }
      const saved = pdpSavePolicy(req.params.tenantId, req.body);
      res.status(201).json(saved);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Failed to store PDP policy' });
    }
  });

  app.delete('/api/tenants/:tenantId/pdp/policies/:policyId', (req, res) => {
    try {
      const result = pdpDeletePolicy(req.params.tenantId, req.params.policyId);
      res.json(result);
    } catch (error: any) {
      res.status(404).json({ error: error.message });
    }
  });

  // 6. Tenant RAG Semantic Vector Retrieval
  app.post('/api/tenants/:tenantId/rag/search', (req, res) => {
    try {
      const tenant = tenantManager.getTenant(req.params.tenantId);
      if (!tenant) {
        res.status(404).json({ error: 'Tenant not found' });
        return;
      }
      const { query, topK, includeDrafts } = req.body;
      const matches = tenant.vectorStore.search(query || '', undefined, topK || 5, Boolean(includeDrafts));
      res.json({ tenantId: tenant.config.id, matches });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // 7. Tenant PIP (Policy Information Point) Retrieval API
  app.get('/api/v1/tenants/:tenantId/pip/policies', (req, res) => {
    try {
      const result = pipQueryPolicies(req.params.tenantId, {
        status: req.query.status as string | undefined,
        category: req.query.category as string | undefined,
        tag: req.query.tag as string | undefined,
        resource: req.query.resource as string | undefined,
        code: req.query.code as string | undefined
      });
      res.json(result);
    } catch (error: any) {
      res.status(404).json({ error: error.message });
    }
  });

  app.get('/api/v1/tenants/:tenantId/pip/policies/:policyCode', (req, res) => {
    try {
      const policy = pipGetPolicyByCode(req.params.tenantId, req.params.policyCode);
      if (!policy) {
        res.status(404).json({ error: `Policy '${req.params.policyCode}' not found in tenant PIP` });
        return;
      }
      res.json({ tenantId: req.params.tenantId, retrievedAt: new Date().toISOString(), policy });
    } catch (error: any) {
      res.status(404).json({ error: error.message });
    }
  });

  app.get('/api/v1/tenants/:tenantId/pip/subjects/:idOrEmail', (req, res) => {
    try {
      const subject = pipResolveSubject(req.params.tenantId, req.params.idOrEmail);
      if (!subject) {
        res.status(404).json({ error: `Subject '${req.params.idOrEmail}' not found in tenant PIP` });
        return;
      }
      res.json({ tenantId: req.params.tenantId, retrievedAt: new Date().toISOString(), subject });
    } catch (error: any) {
      res.status(404).json({ error: error.message });
    }
  });

  // 8. Tenant PEP (Policy Enforcement Point) Runtime API for Integrated Applications
  const handlePepEnforce = (req: express.Request, res: express.Response) => {
    try {
      const tenantId = resolveTenantId(req);
      const authHeader = req.headers['authorization'];
      const bearerKey = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
      const headerKey = (req.headers['x-api-key'] as string | undefined) || bearerKey;

      const decision = pepEvaluateRuntimeRequest(tenantId, req.body, headerKey);
      res.json(decision);
    } catch (error: any) {
      const status = error.statusCode || (error.message?.includes('not found') ? 404 : 400);
      res.status(status).json({ error: error.message || 'PEP evaluation failed' });
    }
  };

  app.post('/api/v1/tenants/:tenantId/pep/enforce', handlePepEnforce);
  app.post('/api/v1/pep/enforce', handlePepEnforce);

  // 9. Tenant Audit Logs, Reconciliation & Provisioning
  app.get('/api/tenants/:tenantId/audit-logs', (req, res) => {
    try {
      res.json(getAuditLogs(req.params.tenantId));
    } catch (error: any) {
      res.status(404).json({ error: error.message });
    }
  });

  app.get('/api/tenants/:tenantId/reconciliation', (req, res) => {
    try {
      const items = getReconciliationItems(req.params.tenantId);
      res.json({
        services: getConnectedServices(req.params.tenantId),
        items,
        driftDetectedCount: items.filter(i => i.driftStatus !== 'IN_SYNC').length
      });
    } catch (error: any) {
      res.status(404).json({ error: error.message });
    }
  });

  app.post('/api/tenants/:tenantId/provision', (req, res) => {
    try {
      const { recommendationId, actor, customDuration, customJustification } = req.body;
      if (!recommendationId) {
        res.status(400).json({ error: 'Missing recommendationId' });
        return;
      }
      const result = executeProvisionAccessTool(
        req.params.tenantId,
        recommendationId,
        actor,
        customDuration,
        customJustification
      );
      res.json(result);
    } catch (error: any) {
      console.error('Error executing provision access:', error);
      res.status(500).json({ error: error.message || 'Failed to provision access' });
    }
  });

  app.post('/api/tenants/:tenantId/reconcile-fix', (req, res) => {
    try {
      const result = reconcileAllServicesTool(req.params.tenantId);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to reconcile services' });
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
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
    console.log(`PrivilegeFlow Multi-Tenant Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
