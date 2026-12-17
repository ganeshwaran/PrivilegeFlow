import React, { useState, useEffect, useCallback } from 'react';
import { Header, AppTab } from './components/Header.js';
import { TenantContextBar } from './components/TenantContextBar.js';
import { CreateTenantModal } from './components/CreateTenantModal.js';
import { ConversationalInterface } from './components/ConversationalInterface.js';
import { PolicyKnowledgeBase } from './components/PolicyKnowledgeBase.js';
import { PepRuntimeConsole } from './components/PepRuntimeConsole.js';
import { UserDirectoryDrawer } from './components/UserDirectoryDrawer.js';
import { AuditTrailView } from './components/AuditTrailView.js';
import { AccessSummaryWidgets } from './components/AccessSummaryWidgets.js';
import {
  ChatMessage,
  AccessPolicy,
  UserIdentity,
  AuditLogEntry,
  ReconciliationItem,
  TenantSummary
} from './types.js';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('chat');
  const [auditSubTab, setAuditSubTab] = useState<'ledger' | 'reconciliation'>('ledger');
  const [tenants, setTenants] = useState<TenantSummary[]>([]);
  const [activeTenantId, setActiveTenantId] = useState<string>('tenant-acme-fin');
  const [isCreateTenantOpen, setIsCreateTenantOpen] = useState<boolean>(false);

  // Tenant-isolated conversational sessions
  const [messagesByTenant, setMessagesByTenant] = useState<Record<string, ChatMessage[]>>({});
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Active tenant data stores
  const [policies, setPolicies] = useState<AccessPolicy[]>([]);
  const [vectorChunkCount, setVectorChunkCount] = useState<number>(0);
  const [users, setUsers] = useState<UserIdentity[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [reconciliationItems, setReconciliationItems] = useState<ReconciliationItem[]>([]);
  const [connectedServices, setConnectedServices] = useState<any[]>([]);
  const [isReconciling, setIsReconciling] = useState<boolean>(false);

  const fetchTenantsRegistry = useCallback(async (): Promise<TenantSummary[]> => {
    const res = await fetch('/api/tenants');
    if (!res.ok) return [];
    const data = await res.json();
    const list: TenantSummary[] = data.tenants || [];
    setTenants(list);
    return list;
  }, []);

  const fetchTenantWorkspaceData = useCallback(async (tenantId: string) => {
    try {
      const [policiesRes, usersRes, auditRes, recRes] = await Promise.all([
        fetch(`/api/tenants/${tenantId}/pdp/policies`),
        fetch(`/api/tenants/${tenantId}/users`),
        fetch(`/api/tenants/${tenantId}/audit-logs`),
        fetch(`/api/tenants/${tenantId}/reconciliation`)
      ]);

      if (policiesRes.ok) {
        const polData = await policiesRes.json();
        setPolicies(polData.policies || []);
        setVectorChunkCount(polData.vectorChunkCount || 0);
      }

      if (usersRes.ok) {
        const usrData = await usersRes.json();
        setUsers(usrData || []);
      }

      if (auditRes.ok) {
        const auditData = await auditRes.json();
        setAuditLogs(auditData || []);
      }

      if (recRes.ok) {
        const recData = await recRes.json();
        setReconciliationItems(recData.items || []);
        setConnectedServices(recData.services || []);
      }
    } catch (error) {
      console.error('Error loading tenant workspace data:', error);
    }
  }, []);

  const refreshActiveTenant = useCallback(async () => {
    await Promise.all([fetchTenantsRegistry(), fetchTenantWorkspaceData(activeTenantId)]);
  }, [activeTenantId, fetchTenantsRegistry, fetchTenantWorkspaceData]);

  useEffect(() => {
    (async () => {
      const list = await fetchTenantsRegistry();
      const initialId =
        list.find(t => t.id === activeTenantId)?.id ||
        list[0]?.id ||
        'tenant-acme-fin';
      setActiveTenantId(initialId);
      await fetchTenantWorkspaceData(initialId);
    })();
  }, []);

  const handleSelectTenant = async (nextTenantId: string) => {
    setActiveTenantId(nextTenantId);
    await fetchTenantWorkspaceData(nextTenantId);
  };

  const handleTenantCreated = async (newTenantId: string) => {
    await fetchTenantsRegistry();
    setActiveTenantId(newTenantId);
    await fetchTenantWorkspaceData(newTenantId);
    setActiveTab('policies');
  };

  const activeTenant = tenants.find(t => t.id === activeTenantId) || tenants[0] || null;
  const activeMessages = messagesByTenant[activeTenantId] || [];

  // Tenant-Isolated Conversational Intent Handler
  const handleSendMessage = async (promptText: string) => {
    if (!promptText.trim() || !activeTenantId) return;

    const targetTenantId = activeTenantId;
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      tenantId: targetTenantId,
      sender: 'user',
      content: promptText,
      timestamp: new Date().toISOString()
    };

    setMessagesByTenant(prev => ({
      ...prev,
      [targetTenantId]: [...(prev[targetTenantId] || []), userMsg]
    }));
    setIsLoading(true);

    try {
      const response = await fetch(`/api/tenants/${targetTenantId}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: promptText,
          history: messagesByTenant[targetTenantId] || []
        })
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      const data = await response.json();

      const assistantMsg: ChatMessage = {
        id: `assist-${Date.now()}`,
        tenantId: targetTenantId,
        sender: 'assistant',
        content: data.replyText,
        timestamp: new Date().toISOString(),
        mcpSteps: data.mcpSteps || [],
        recommendation: data.recommendation
      };

      setMessagesByTenant(prev => ({
        ...prev,
        [targetTenantId]: [...(prev[targetTenantId] || []), assistantMsg]
      }));
    } catch (error: any) {
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        tenantId: targetTenantId,
        sender: 'assistant',
        content: `Error processing access intent for ${activeTenant?.name || targetTenantId}: ${error.message || 'Unknown orchestrator failure'}.`,
        timestamp: new Date().toISOString()
      };
      setMessagesByTenant(prev => ({
        ...prev,
        [targetTenantId]: [...(prev[targetTenantId] || []), errorMsg]
      }));
    } finally {
      setIsLoading(false);
    }
  };

  // Tenant-Isolated Approval & Provisioning Handler
  const handleApproveRecommendation = async (
    recommendationId: string,
    durationHours: number | null,
    justification: string
  ) => {
    const targetTenantId = activeTenantId;
    const actorLabel = activeTenant
      ? `${activeTenant.adminActor.name} (${activeTenant.adminActor.role})`
      : 'Tenant Admin';

    const response = await fetch(`/api/tenants/${targetTenantId}/provision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recommendationId,
        actor: actorLabel,
        customDuration: durationHours,
        customJustification: justification
      })
    });

    if (!response.ok) {
      throw new Error('Failed to provision access');
    }

    const result = await response.json();

    setMessagesByTenant(prev => ({
      ...prev,
      [targetTenantId]: (prev[targetTenantId] || []).map(msg =>
        msg.recommendation && msg.recommendation.id === recommendationId
          ? { ...msg, executedAuditId: result.auditLog?.id }
          : msg
      )
    }));

    await refreshActiveTenant();
  };

  // Tenant-Isolated Reconciliation Handler
  const handleReconcileAll = async () => {
    setIsReconciling(true);
    try {
      const response = await fetch(`/api/tenants/${activeTenantId}/reconcile-fix`, {
        method: 'POST'
      });
      if (response.ok) {
        await refreshActiveTenant();
      }
    } catch (e) {
      console.error('Reconciliation error:', e);
    } finally {
      setIsReconciling(false);
    }
  };

  const driftCount = reconciliationItems.filter(i => i.driftStatus !== 'IN_SYNC').length;

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-900 font-sans antialiased flex flex-col selection:bg-indigo-500 selection:text-white">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        driftCount={driftCount}
        onOpenCreateTenant={() => setIsCreateTenantOpen(true)}
      />

      <TenantContextBar
        tenants={tenants}
        activeTenant={activeTenant}
        onSelectTenant={handleSelectTenant}
        onNavigateToDrift={() => {
          setAuditSubTab('reconciliation');
          setActiveTab('audit');
        }}
        onNavigateToPep={() => setActiveTab('pep')}
        onNavigateToPdp={() => setActiveTab('policies')}
      />

      <main className="flex-1">
        {activeTab === 'chat' && activeTenant && (
          <div className="max-w-5xl mx-auto px-3 sm:px-6 pt-4">
            <AccessSummaryWidgets
              tenant={activeTenant}
              users={users}
              auditLogs={auditLogs}
              reconciliationItems={reconciliationItems}
              connectedServices={connectedServices}
              onQuickAction={(prompt) => handleSendMessage(prompt)}
              defaultExpanded={activeMessages.length === 0}
            />
            <ConversationalInterface
              tenant={activeTenant}
              messages={activeMessages}
              onSendMessage={handleSendMessage}
              onApproveRecommendation={handleApproveRecommendation}
              isLoading={isLoading}
              onClearChat={() =>
                setMessagesByTenant(prev => ({ ...prev, [activeTenantId]: [] }))
              }
            />
          </div>
        )}

        {activeTab === 'policies' && activeTenant && (
          <PolicyKnowledgeBase
            tenant={activeTenant}
            policies={policies}
            vectorChunkCount={vectorChunkCount}
            users={users}
            onPoliciesChanged={refreshActiveTenant}
          />
        )}

        {activeTab === 'pep' && activeTenant && (
          <PepRuntimeConsole
            tenant={activeTenant}
            users={users}
            policies={policies}
            onTenantUpdated={refreshActiveTenant}
            onNavigateToAudit={() => {
              setAuditSubTab('ledger');
              setActiveTab('audit');
            }}
          />
        )}

        {activeTab === 'directory' && activeTenant && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <AccessSummaryWidgets
              tenant={activeTenant}
              users={users}
              auditLogs={auditLogs}
              reconciliationItems={reconciliationItems}
              connectedServices={connectedServices}
              onQuickAction={(prompt) => {
                setActiveTab('chat');
                handleSendMessage(prompt);
              }}
              defaultExpanded={false}
            />
            <UserDirectoryDrawer
              tenant={activeTenant}
              users={users}
              onUserAdded={refreshActiveTenant}
              onSelectUserForIntent={(userName) => {
                setActiveTab('chat');
                handleSendMessage(
                  `As ${activeTenant.adminActor.name}, review and configure least-privilege access for ${userName}.`
                );
              }}
            />
          </div>
        )}

        {activeTab === 'audit' && activeTenant && (
          <AuditTrailView
            tenant={activeTenant}
            auditLogs={auditLogs}
            reconciliationItems={reconciliationItems}
            connectedServices={connectedServices}
            onReconcileAll={handleReconcileAll}
            isReconciling={isReconciling}
            subTab={auditSubTab}
            onSubTabChange={setAuditSubTab}
          />
        )}
      </main>

      <CreateTenantModal
        isOpen={isCreateTenantOpen}
        onClose={() => setIsCreateTenantOpen(false)}
        onCreated={handleTenantCreated}
      />
    </div>
  );
}
