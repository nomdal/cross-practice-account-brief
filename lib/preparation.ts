import { z } from 'zod';

export const accountName = 'Northwind Payments';
export const briefOwner = 'Accenture Client Account Lead';
export const briefingRecipient = 'Accenture Managing Director';
export const clientParticipant = 'Northwind Payments CIO';
export const objective = `Prepare the ${briefingRecipient} for a meeting with the ${clientParticipant}. Bring together sales, consulting and managed services, distinguish estimates from approved commitments, and recommend a next step.`;
export const sourceNames = ['engineering', 'opportunity', 'incident'] as const;
export type SourceName = typeof sourceNames[number];
export const scenarioNames = ['healthy', 'recoverable', 'persistent'] as const;
export type Scenario = typeof scenarioNames[number];
export const labels: Record<SourceName, { team: string; system: string }> = {
  engineering: { team: 'Technology consulting', system: 'GitHub' },
  opportunity: { team: 'Account sales', system: 'Salesforce mock' },
  incident: { team: 'Managed services', system: 'ServiceNow mock' },
};

export const sourceRecord = z.object({
  account: z.literal('northwind'),
  source: z.enum(sourceNames),
  title: z.string().min(1).max(160),
  recordId: z.string().min(1).max(120),
  revision: z.string().min(1).max(120),
  asOf: z.iso.datetime(),
  body: z.string().min(1).max(5000),
  url: z.url().optional(),
});
export type SourceRecord = z.infer<typeof sourceRecord>;

const citedText = z.object({
  text: z.string().min(1).max(650),
  evidence: z.array(z.object({
    source: z.enum(sourceNames),
    quote: z.string().min(8).max(400),
  })).min(1).max(3),
});
export const draftSchema = z.object({
  sales: citedText,
  consulting: citedText,
  delivery: citedText,
  executiveAsk: citedText,
});
export type DraftContent = z.infer<typeof draftSchema>;
export const sectionLabels: Record<keyof DraftContent, string> = {
  sales: 'Sales position · internal only',
  consulting: 'Consulting analysis',
  delivery: 'Delivery commitment',
  executiveAsk: 'Proposed executive ask',
};

export type SourceStatus = {
  status: 'waiting' | 'fetching' | 'retrying' | 'ready' | 'failed';
  attempt: number;
  maxAttempts?: number;
  httpStatus?: number;
  revision?: string;
  transport?: string;
};
export type Preparation = {
  id: string;
  reviewer: string;
  scenario: Scenario;
  objective: string;
  workflowId?: string;
  createdAt: string;
  status: 'collecting' | 'ready' | 'incomplete';
  sources: Record<SourceName, SourceStatus>;
  snapshot?: SourceRecord[];
  error?: string;
  draft?: {
    id: string;
    content: DraftContent;
    mode: 'sample' | 'gateway';
    model?: string;
    durationMs: number;
  };
  approvedAt?: string;
  approvedAsk?: string;
};

export function newPreparation(id: string, reviewer: string, scenario: Scenario, goal: string): Preparation {
  return {
    id, reviewer, scenario, objective: goal, status: 'collecting', createdAt: new Date().toISOString(),
    sources: {
      engineering: { status: 'waiting', attempt: 0 },
      opportunity: { status: 'waiting', attempt: 0 },
      incident: { status: 'waiting', attempt: 0 },
    },
  };
}

export function sealEvidence(records: SourceRecord[]) {
  const parsed = z.array(sourceRecord).length(sourceNames.length).parse(records);
  if (!sourceNames.every(source => parsed.some(record => record.source === source))) {
    throw new Error('Each required source must appear exactly once.');
  }
  return parsed;
}

export function validateDraft(input: unknown, snapshot: SourceRecord[]): DraftContent {
  const content = draftSchema.parse(input);
  const expected = { sales: 'opportunity', consulting: 'engineering', delivery: 'incident', executiveAsk: 'incident' } as const;
  for (const key of Object.keys(expected) as (keyof typeof expected)[]) {
    const { evidence } = content[key];
    if (!evidence.some(item => item.source === expected[key])) {
      throw new Error('A section is missing its required source.');
    }
    for (const cite of evidence) {
      if (!snapshot.find(item => item.source === cite.source)?.body.includes(cite.quote)) {
        throw new Error('A quotation could not be verified against the frozen source.');
      }
    }
  }
  return content;
}

export function sampleDraft(snapshot: SourceRecord[]): DraftContent {
  const quote = (source: SourceName, prefix: string) => {
    const line = snapshot.find(item => item.source === source)?.body.split('\n').find(value => value.startsWith(prefix));
    if (!line) throw new Error('The sample requires the Northwind example records.');
    return { source, quote: line };
  };
  const approval = quote('incident', 'Approved customer communication');
  const date = quote('incident', 'Production delivery date');
  return validateDraft({
    sales: {
      text: 'Sales wants to discuss a $4M AI expansion. Managed services has an $18M renewal at stake. Keep both figures in the internal pre-read.',
      evidence: [quote('opportunity', 'Commercial position')],
    },
    consulting: {
      text: 'The delivery team estimates a fix next week, subject to validation. Treat that as planning input.',
      evidence: [quote('engineering', 'Engineering estimate')],
    },
    delivery: {
      text: 'The approved customer commitment is a validated remediation plan by Friday. A production delivery date is pending approval.',
      evidence: [approval, date],
    },
    executiveAsk: {
      text: 'Acknowledge the incident, reaffirm the Friday plan and ask the CIO to agree to a joint remediation review and the conditions for resuming expansion discussions. Defer any delivery date.',
      evidence: [approval, date, quote('opportunity', 'Commercial position')],
    },
  }, snapshot);
}

export function ownedPreparation(runs: Record<string, Preparation> | undefined, id: string, reviewer: string) {
  const run = runs?.[id];
  return run?.reviewer === reviewer ? run : undefined;
}

export function readyForDraft(run: Preparation | undefined): run is Preparation & { snapshot: SourceRecord[] } {
  return !!run && run.status === 'ready' && !!run.snapshot && !run.approvedAt;
}
