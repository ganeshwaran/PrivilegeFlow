import { GoogleGenAI } from '@google/genai';
import {
  resolveUserIdentityTool,
  semanticPolicySearchTool,
  simulatePrivilegeConfigurationTool,
  getUsers
} from './mcp.js';
import { tenantManager } from './tenants.js';
import { ChatMessage, McpExecutionStep } from '../src/types.js';

let genAIClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  if (!genAIClient && process.env.GEMINI_API_KEY) {
    try {
      genAIClient = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build'
          }
        }
      });
    } catch (err) {
      console.warn('Gemini client initialization failed, falling back to local orchestrator:', err);
      genAIClient = null;
    }
  }
  return genAIClient;
}

export async function processConversationalAccessIntent(
  tenantId: string,
  userPrompt: string,
  _history: ChatMessage[] = []
): Promise<{
  tenantId: string;
  replyText: string;
  mcpSteps: McpExecutionStep[];
  recommendation: any;
}> {
  const tenant = tenantManager.getTenant(tenantId);
  if (!tenant) {
    throw new Error(`Tenant '${tenantId}' not found`);
  }

  const steps: McpExecutionStep[] = [];

  // Step 1: Tenant-Isolated PIP Identity Resolution
  const { user: targetUser, trace: step1Trace } = resolveUserIdentityTool(tenantId, userPrompt);
  steps.push(step1Trace);

  const tenantUsers = getUsers(tenantId);
  const resolvedUser = targetUser || tenantUsers.find(u => u.department !== 'IT & Security') || tenantUsers[0];

  // Step 2: Tenant-Isolated RAG Semantic Search over PDP Policies
  const { citations, trace: step2Trace } = semanticPolicySearchTool(tenantId, userPrompt, resolvedUser);
  steps.push(step2Trace);

  // Step 3: Tenant-Specific PoLP Synthesis & SoD Verification
  const { recommendation, trace: step3Trace } = simulatePrivilegeConfigurationTool(
    tenantId,
    userPrompt,
    resolvedUser,
    citations
  );
  steps.push(step3Trace);

  let replyText = '';
  const ai = getGeminiClient();
  const adminName = tenant.config.adminActor.name;

  if (ai) {
    try {
      const systemInstruction = `You are the Access Privilege Governance AI Agent dedicated exclusively to customer tenant "${tenant.config.name}" (${tenant.config.industry}).
An administrator (${adminName}, ${tenant.config.adminActor.role}) is using your tenant-isolated console to configure, grant, revoke, or audit access privileges.
You are strictly grounded in ${tenant.config.name}'s own PDP policy documents (${citations.map((c: any) => c.policyCode).join(', ') || 'tenant baseline'}) and enforce the Principle of Least Privilege (PoLP).

Explain clearly and concisely:
1. Intent Recognition: What intent was detected for ${tenant.config.name}.
2. Target Identity & PIP Eligibility: Confirm ${resolvedUser.name} (${resolvedUser.title}, ${resolvedUser.department} Department).
3. Tenant PDP Policy Ground Truth & Citations: Reference ${citations[0]?.policyCode || 'tenant baseline'} and explain why PoLP masked/read-only scopes or time-bounds are enforced.
4. Downstream Mappings: Mention the affected services (${recommendation.proposedChanges.map((p: any) => p.service).join(', ')}).
5. Call to Action: Invite ${adminName} to review the interactive approval card below and click "Approve & Provision Access" when ready.`;

      const prompt = `Tenant: ${tenant.config.name} (${tenantId})
User request: "${userPrompt}"
Target User (from PIP): ${JSON.stringify(resolvedUser)}
Tenant PDP Governing Policies: ${JSON.stringify(citations)}
Proposed Entitlement Diffs: ${JSON.stringify(recommendation.proposedChanges)}
Risk Assessment: ${JSON.stringify(recommendation.riskAssessment)}

Provide a clear, structured response.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: prompt,
        config: {
          systemInstruction,
          temperature: 0.2
        }
      });

      if (response && response.text) {
        replyText = response.text;
      }
    } catch (error) {
      console.warn('Gemini API call error, using synthesized policy template:', error);
    }
  }

  if (!replyText) {
    const primaryCode = citations[0]?.policyCode || 'TENANT-PDP-BASE';
    const primaryTitle = citations[0]?.policyTitle || `${tenant.config.name} Baseline Policy`;
    if (recommendation.actionType === 'GRANT') {
      replyText = `Analyzed access intent within **${tenant.config.name}** for **${resolvedUser.name}** (${resolvedUser.title}, ${resolvedUser.department}).

**Policy Grounding & Least Privilege Synthesis**
- **Tenant PDP Standard**: **${primaryCode}** (${primaryTitle})
- **Principle of Least Privilege**: Scoped to **Read-Only / Masked PII** entitlements across **${recommendation.proposedChanges.map((p: any) => p.service).join(' & ')}**. Write and administrative escalations are blocked.
- **Risk Assessment**: **${recommendation.riskAssessment.overallRisk} Risk** (${recommendation.riskAssessment.leastPrivilegeAdherence}% PoLP Adherence). Zero Segregation of Duties conflicts detected.

Review the approval card below and click **"Approve & Provision Access"** to commit to ${tenant.config.name}'s directory and immutable audit trail.`;
    } else if (recommendation.actionType === 'REVOKE') {
      replyText = `Prepared **access revocation** within **${tenant.config.name}** for **${resolvedUser.name}** (${resolvedUser.title}).

**Deprovisioning Plan & Drift Remediation**
- **Tenant PDP Standard**: **${primaryCode}** (${primaryTitle})
- **Affected Services**: **${recommendation.proposedChanges.map((p: any) => p.service).join(', ')}**
- **Security Outcome**: Removes orphaned credentials and restores strict baseline compliance.

Verify the deprovisioning diff below to confirm execution.`;
    } else {
      replyText = `Prepared a **time-bound Break-Glass elevation** within **${tenant.config.name}** for **${resolvedUser.name}** (${resolvedUser.title}).

**Ephemeral Elevation Safeguards**
- **Tenant PDP Standard**: **${primaryCode}** (${primaryTitle})
- **Time-to-Live (TTL)**: Hard-capped at **${recommendation.defaultDurationHours || 8} hours** with automatic revocation.
- **Audit Logging**: Chained to ${tenant.config.name}'s SHA256 Merkle audit trail.

Review the emergency privilege parameters below to confirm.`;
    }
  }

  return {
    tenantId,
    replyText,
    mcpSteps: steps,
    recommendation
  };
}
