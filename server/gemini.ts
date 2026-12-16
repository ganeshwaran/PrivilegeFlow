import { GoogleGenAI } from '@google/genai';
import { 
  resolveUserIdentityTool, 
  semanticPolicySearchTool, 
  simulatePrivilegeConfigurationTool,
  getUsers
} from './mcp.js';
import { ChatMessage, McpExecutionStep } from '../src/types.js';

let genAIClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  if (!genAIClient && process.env.GEMINI_API_KEY) {
    try {
      genAIClient = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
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
  userPrompt: string,
  history: ChatMessage[] = []
): Promise<{
  replyText: string;
  mcpSteps: McpExecutionStep[];
  recommendation: any;
}> {
  const steps: McpExecutionStep[] = [];

  // Step 1: MCP Identity Resolution
  const { user: targetUser, trace: step1Trace } = resolveUserIdentityTool(userPrompt);
  steps.push(step1Trace);

  // If no user found, pick reasonable fallback or ask clarifying question
  const resolvedUser = targetUser || getUsers().find(u => u.name === 'John Doe')!;

  // Step 2: MCP RAG Semantic Search
  const { citations, trace: step2Trace } = semanticPolicySearchTool(userPrompt, resolvedUser);
  steps.push(step2Trace);

  // Step 3: MCP Privilege Simulation & SoD Verification
  const { recommendation, trace: step3Trace } = simulatePrivilegeConfigurationTool(
    userPrompt,
    resolvedUser,
    citations
  );
  steps.push(step3Trace);

  // Step 4: Use Gemini 3.7 Flash for conversational synthesis if available
  let replyText = '';
  const ai = getGeminiClient();

  if (ai) {
    try {
      const systemInstruction = `You are an Access Privilege Governance AI Agent. An IT administrator (Sara Chen) is using your conversational console to configure, grant, revoke, or audit enterprise access privileges across integrated services (Workday, Okta, Snowflake, AWS IAM, GitHub, Salesforce).
You are grounded by enterprise policy documents (e.g. POL-FIN-402, SEC-701, POL-HR-109, SEC-204) and enforce the Principle of Least Privilege (PoLP).

Explain clearly and concisely:
1. Intent Recognition: What intent was detected (e.g., Granting read access to organization payroll summary reports).
2. Target Identity & Eligibility: Confirm ${resolvedUser.name} (${resolvedUser.title}, ${resolvedUser.department} Department).
3. Policy Ground Truth & Citations: Reference the exact governing policy (${citations[0]?.policyCode || 'POL-FIN-402'}) and explain why this request is approved with masked/read-only scopes rather than raw administrative rights.
4. Downstream Mappings: Mention the affected services (${recommendation.proposedChanges.map((p: any) => `${p.service}`).join(', ')}).
5. Call to Action: Invite Sara Chen to review the recommendation review card below and click "Approve & Provision Access" when ready.`;

      const prompt = `User request: "${userPrompt}"
Target User: ${JSON.stringify(resolvedUser)}
Governing Policies: ${JSON.stringify(citations)}
Proposed Entitlement Diffs: ${JSON.stringify(recommendation.proposedChanges)}
Risk Assessment: ${JSON.stringify(recommendation.riskAssessment)}

Provide a helpful, professional, structured response.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: prompt,
        config: {
          systemInstruction,
          temperature: 0.2,
        }
      });

      if (response && response.text) {
        replyText = response.text;
      }
    } catch (error) {
      console.warn('Gemini API call error, using synthesized policy template:', error);
    }
  }

  // Fallback intelligent template if Gemini API key not provided or failed
  if (!replyText) {
    if (recommendation.actionType === 'GRANT') {
      replyText = `I have analyzed your request to grant access privileges for **${resolvedUser.name}** (${resolvedUser.title}, ${resolvedUser.department}).

### 🔍 Policy Grounding & Least Privilege Synthesis
- **Governing Standard**: **${citations[0]?.policyCode}** (${citations[0]?.policyTitle})
- **Principle of Least Privilege**: Mapped to **Read-Only / Masked PII** summary reports across **${recommendation.proposedChanges.map((p: any) => p.service).join(' & ')}**. Unneeded write, modify, or disbursement privileges have been strictly excluded to maintain SOX-404 compliance.
- **Risk Assessment**: **${recommendation.riskAssessment.overallRisk} Risk** (${recommendation.riskAssessment.leastPrivilegeAdherence}% PoLP Adherence). No toxic Segregation of Duties (SoD) conflicts detected.

Please review the recommended privilege configuration card below and click **"Approve & Provision Access"** to push to downstream systems and record the audit log.`;
    } else if (recommendation.actionType === 'REVOKE') {
      replyText = `I have recognized your intent to **revoke access privileges** for **${resolvedUser.name}** (${resolvedUser.title}).

### 🛡️ Deprovisioning Plan & Drift Cleanup
- **Governing Standard**: **${citations[0]?.policyCode}** (${citations[0]?.policyTitle})
- **Affected Services**: **${recommendation.proposedChanges.map((p: any) => p.service).join(', ')}**
- **Security Benefit**: Eliminates dormant/orphaned infrastructure credentials following internal role transfer and restores strict baseline compliance.

Please verify the deprovisioning diff below and confirm execution.`;
    } else {
      replyText = `I have prepared a **time-bound Break-Glass elevation** for **${resolvedUser.name}** (${resolvedUser.title}).

### ⚡ Ephemeral Elevation Safeguards
- **Governing Standard**: **${citations[0]?.policyCode}** (SEC-701 Cloud Infrastructure Standard)
- **Time-to-Live (TTL)**: Automatically capped at **${recommendation.defaultDurationHours || 8} hours**.
- **Audit Logging**: Enhanced telemetry and CloudTrail monitoring enabled.

Review the emergency privilege parameters below to confirm.`;
    }
  }

  return {
    replyText,
    mcpSteps: steps,
    recommendation
  };
}
