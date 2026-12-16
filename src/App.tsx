import React, { useState, useEffect } from 'react';
import { Header } from './components/Header.js';
import { ConversationalInterface } from './components/ConversationalInterface.js';
import { PolicyKnowledgeBase } from './components/PolicyKnowledgeBase.js';
import { UserDirectoryDrawer } from './components/UserDirectoryDrawer.js';
import { AuditTrailView } from './components/AuditTrailView.js';
import { ReconciliationDashboard } from './components/ReconciliationDashboard.js';
import { AccessSummaryWidgets } from './components/AccessSummaryWidgets.js';
import { 
  ChatMessage, 
  AccessPolicy, 
  UserIdentity, 
  AuditLogEntry, 
  ReconciliationItem,
  ServiceName
} from './types.js';

export default function App() {
  const [activeTab, setActiveTab] = useState<'chat' | 'policies' | 'directory' | 'audit' | 'reconciliation'>('chat');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [policies, setPolicies] = useState<AccessPolicy[]>([]);
  const [vectorChunkCount, setVectorChunkCount] = useState<number>(0);
  const [users, setUsers] = useState<UserIdentity[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [reconciliationItems, setReconciliationItems] = useState<ReconciliationItem[]>([]);
  const [connectedServices, setConnectedServices] = useState<any[]>([]);
  const [isReconciling, setIsReconciling] = useState<boolean>(false);

  // Initial Data Fetch from Express Server
  const fetchAllData = async () => {
    try {
      const [policiesRes, usersRes, auditRes, recRes] = await Promise.all([
        fetch('/api/policies'),
        fetch('/api/users'),
        fetch('/api/audit-logs'),
        fetch('/api/reconciliation')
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
      console.error('Error loading initial enterprise data:', error);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Conversational Intent Handler
  const handleSendMessage = async (promptText: string) => {
    if (!promptText.trim()) return;

    const userMessageId = `user-${Date.now()}`;
    const userMsg: ChatMessage = {
      id: userMessageId,
      sender: 'user',
      content: promptText,
      timestamp: new Date().toISOString()
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: promptText,
          history: messages
        })
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      const data = await response.json();

      const assistantMsg: ChatMessage = {
        id: `assist-${Date.now()}`,
        sender: 'assistant',
        content: data.replyText,
        timestamp: new Date().toISOString(),
        mcpSteps: data.mcpSteps || [],
        recommendation: data.recommendation
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (error: any) {
      console.error('Chat error:', error);
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        sender: 'assistant',
        content: `Encountered an error while processing access intent: ${error.message || 'Unknown orchestrator failure'}. Please verify backend connection.`,
        timestamp: new Date().toISOString()
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  // Approval & Provisioning Handler
  const handleApproveRecommendation = async (
    recommendationId: string, 
    durationHours: number | null, 
    justification: string
  ) => {
    try {
      const response = await fetch('/api/provision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recommendationId,
          actor: 'Sara Chen (IT Admin)',
          customDuration: durationHours,
          customJustification: justification
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to provision access`);
      }

      const result = await response.json();

      // Update message state to mark as executed
      setMessages((prev) =>
        prev.map((msg) => {
          if (msg.recommendation && msg.recommendation.id === recommendationId) {
            return {
              ...msg,
              executedAuditId: result.auditLog?.id
            };
          }
          return msg;
        })
      );

      // Refresh users, audit logs, and reconciliation status
      await fetchAllData();
    } catch (err) {
      console.error('Provisioning execution error:', err);
      throw err;
    }
  };

  // Reconcile All Drifted Services Handler
  const handleReconcileAll = async () => {
    setIsReconciling(true);
    try {
      const response = await fetch('/api/reconcile-fix', {
        method: 'POST'
      });
      if (response.ok) {
        await fetchAllData();
      }
    } catch (e) {
      console.error('Reconciliation error:', e);
    } finally {
      setIsReconciling(false);
    }
  };

  const driftCount = reconciliationItems.filter(i => i.driftStatus !== 'IN_SYNC').length;

  return (
    <div className="min-h-screen bg-slate-100/60 text-slate-900 font-sans antialiased flex flex-col selection:bg-indigo-500 selection:text-white">
      {/* Top Application Header */}
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        driftCount={driftCount}
        onRefreshReconciliation={fetchAllData}
      />

      {/* Main Content Area based on Active Tab */}
      <main className="flex-1">
        {activeTab === 'chat' && (
          <div className="max-w-5xl mx-auto px-3 sm:px-6 pt-4">
            <AccessSummaryWidgets
              users={users}
              auditLogs={auditLogs}
              reconciliationItems={reconciliationItems}
              connectedServices={connectedServices}
              onQuickAction={(prompt) => {
                handleSendMessage(prompt);
              }}
              defaultExpanded={messages.length === 0}
            />
            <ConversationalInterface
              messages={messages}
              onSendMessage={handleSendMessage}
              onApproveRecommendation={handleApproveRecommendation}
              isLoading={isLoading}
              onClearChat={() => setMessages([])}
            />
          </div>
        )}

        {activeTab === 'policies' && (
          <PolicyKnowledgeBase
            policies={policies}
            vectorChunkCount={vectorChunkCount}
          />
        )}

        {activeTab === 'directory' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <AccessSummaryWidgets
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
              users={users}
              onSelectUserForIntent={(userName) => {
                setActiveTab('chat');
                handleSendMessage(`As IT admin Sara, grant ${userName} access to read payroll summary report of the organization.`);
              }}
            />
          </div>
        )}

        {activeTab === 'audit' && (
          <AuditTrailView
            auditLogs={auditLogs}
          />
        )}

        {activeTab === 'reconciliation' && (
          <ReconciliationDashboard
            items={reconciliationItems}
            services={connectedServices}
            onReconcileAll={handleReconcileAll}
            isReconciling={isReconciling}
          />
        )}
      </main>
    </div>
  );
}
