import { AccessPolicy, PolicyCitationMatch, UserIdentity } from '../src/types.js';
import { INITIAL_POLICIES } from './data.js';

export interface VectorChunk {
  id: string;
  policyId: string;
  policyCode: string;
  policyTitle: string;
  section: string;
  text: string;
  vector: number[]; // Simulated semantic vector embedding
  tags: string[];
}

// Generate a deterministic pseudo-semantic vector from text tokens for the in-memory RAG layer
function generateEmbedding(text: string): number[] {
  const dimensions = 32;
  const vector = new Array(dimensions).fill(0);
  const words = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  
  const keywords: { [key: string]: number } = {
    payroll: 0, salary: 0, compensation: 0, financial: 1, fp: 1, budget: 1, ledger: 1,
    summary: 2, aggregate: 2, masked: 2, anonymized: 2,
    read: 3, view: 3, readonly: 3, audit: 3,
    admin: 4, root: 4, superuser: 4, write: 4, edit: 4, modify: 4, delete: 4,
    emergency: 5, breakglass: 5, incident: 5, temporary: 5,
    aws: 6, cloud: 6, kubernetes: 6, eks: 6, infrastructure: 6,
    workday: 7, hcm: 7, hr: 7, worker: 7, personnel: 7,
    snowflake: 8, analytics: 8, warehouse: 8, sql: 8, database: 8,
    okta: 9, sso: 9, saml: 9, group: 9, identity: 9,
    github: 10, repo: 10, git: 10, branch: 10, code: 10,
    salesforce: 11, crm: 11, customer: 11, cases: 11,
    sox: 12, soc2: 12, compliance: 12, gdpr: 12, pii: 12, hipaa: 12,
    sod: 13, toxic: 13, segregation: 13, conflict: 13, separation: 13,
    revoke: 14, remove: 14, offboard: 14, transfer: 14, drift: 14,
    john: 15, sara: 16, marcus: 17, elena: 18, priya: 19, david: 20, alex: 21
  };

  words.forEach((word) => {
    if (keywords[word] !== undefined) {
      const idx = keywords[word];
      vector[idx] = (vector[idx] || 0) + 1.5;
    }
    // Hash other words across remaining dimensions
    let hash = 0;
    for (let i = 0; i < word.length; i++) {
      hash = (hash << 5) - hash + word.charCodeAt(i);
      hash |= 0;
    }
    const targetDim = Math.abs(hash) % dimensions;
    vector[targetDim] += 0.35;
  });

  // Normalize vector to unit length
  const magnitude = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0)) || 1;
  return vector.map(v => Number((v / magnitude).toFixed(4)));
}

function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

export class PolicyVectorStore {
  private chunks: VectorChunk[] = [];
  private policies: AccessPolicy[] = [];

  constructor(policies: AccessPolicy[] = INITIAL_POLICIES) {
    this.policies = policies;
    this.indexPolicies();
  }

  private indexPolicies() {
    this.chunks = [];
    for (const policy of this.policies) {
      // Chunk 1: Policy Overview & Description
      this.chunks.push({
        id: `${policy.id}-overview`,
        policyId: policy.id,
        policyCode: policy.code,
        policyTitle: policy.title,
        section: 'Policy Overview & Purpose',
        text: `${policy.code}: ${policy.title}. ${policy.description} Enforcement: ${policy.enforcementLevel}. Tags: ${policy.tags.join(', ')}`,
        vector: generateEmbedding(`${policy.code} ${policy.title} ${policy.description} ${policy.tags.join(' ')}`),
        tags: policy.tags
      });

      // Chunk 2: Granular Rules
      for (const rule of policy.rules) {
        const ruleText = `Rule ${rule.id} (${rule.ruleTitle}): ${rule.conditionDescription}. Allowed Depts: ${rule.allowedDepartments.join(', ')}. Allowed Roles: ${rule.allowedRoles.join(', ')}. Target Resources: ${rule.targetResources.join(', ')}. Requires MFA: ${rule.requiresMFA}. Requires Justification: ${rule.requiresJustification}. Max Duration: ${rule.maxDurationHours || 'Permanent'}h.`;
        this.chunks.push({
          id: `${policy.id}-${rule.id}`,
          policyId: policy.id,
          policyCode: policy.code,
          policyTitle: policy.title,
          section: rule.ruleTitle,
          text: ruleText,
          vector: generateEmbedding(ruleText),
          tags: policy.tags
        });
      }

      // Chunk 3: Full Legal / Compliance Text
      this.chunks.push({
        id: `${policy.id}-fulltext`,
        policyId: policy.id,
        policyCode: policy.code,
        policyTitle: policy.title,
        section: 'Standard Text & Constraints',
        text: policy.fullText,
        vector: generateEmbedding(policy.fullText),
        tags: policy.tags
      });
    }
  }

  public search(query: string, targetUser?: UserIdentity, topK: number = 3): PolicyCitationMatch[] {
    const queryVec = generateEmbedding(query);
    
    const scoredChunks = this.chunks.map(chunk => {
      const sim = cosineSimilarity(queryVec, chunk.vector);
      return {
        chunk,
        score: sim
      };
    });

    // Sort descending by similarity
    scoredChunks.sort((a, b) => b.score - a.score);

    // Group by unique policy and return top matches with domain checks
    const matchesMap = new Map<string, PolicyCitationMatch>();

    for (const item of scoredChunks) {
      if (matchesMap.size >= topK) break;
      const { chunk, score } = item;
      if (score < 0.20 && matchesMap.size > 0) continue;

      if (!matchesMap.has(chunk.policyId)) {
        const policy = this.policies.find(p => p.id === chunk.policyId);
        if (!policy) continue;

        // Check whether user context satisfies or requires safeguard according to the policy
        let isSatisfied = true;
        let notice = 'Compliant with policy conditions.';

        if (targetUser) {
          // Check department/role matching against policy rules
          const ruleMatching = policy.rules.find(r => 
            r.allowedDepartments.includes(targetUser.department) || 
            r.allowedRoles.some(role => targetUser.title.toLowerCase().includes(role.toLowerCase()) || targetUser.currentRoles.includes(role))
          );

          if (!ruleMatching) {
            if (policy.enforcementLevel === 'STRICT_ENFORCE') {
              isSatisfied = false;
              notice = `User department (${targetUser.department}) requires secondary exception or time-bound authorization.`;
            }
          } else {
            notice = `User (${targetUser.name}) qualifies under rule '${ruleMatching.ruleTitle}' for role '${targetUser.title}'.`;
          }
        }

        matchesMap.set(chunk.policyId, {
          policyId: policy.id,
          policyCode: policy.code,
          policyTitle: policy.title,
          snippet: chunk.text.length > 220 ? chunk.text.substring(0, 220) + '...' : chunk.text,
          similarityScore: Number(Math.min(0.99, Math.max(0.65, score + 0.35)).toFixed(2)),
          isSatisfied,
          enforcementNotice: notice,
          complianceTags: policy.tags
        });
      }
    }

    return Array.from(matchesMap.values());
  }

  public getAllPolicies(): AccessPolicy[] {
    return this.policies;
  }

  public getVectorChunks(): VectorChunk[] {
    return this.chunks;
  }
}

export const vectorStore = new PolicyVectorStore();
