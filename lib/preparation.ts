import { z } from 'zod';

// Keep the integration ID stable for stored evidence and in-flight runs.
export const accountId = 'northwind';
export const accountName = 'NoahBankLLC';
export const briefOwner = 'Accenture Client Account Lead';
export const briefingRecipient = 'Accenture Managing Director';
export const clientParticipant = 'NoahBankLLC CIO';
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
  account: z.literal(accountId),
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
export const reviewOptions = {
  'joint-review': {
    label: 'Joint remediation review',
    text: 'Reaffirm the Friday remediation plan and ask the CIO to agree to a joint remediation review. Defer any production delivery date.',
  },
  'review-and-expansion': {
    label: 'Joint review and expansion follow-up',
    text: 'Reaffirm the Friday remediation plan and ask the CIO to agree to a joint remediation review. Agree when to revisit expansion. Defer any production delivery date.',
  },
} as const;
export const reviewFocus = z.enum(['joint-review', 'review-and-expansion']);
export type ReviewFocus = z.infer<typeof reviewFocus>;
export const defaultReviewFocus: ReviewFocus = 'joint-review';

export const modelDraftSchema = z.object({
  sales: z.string().min(1).max(650),
  consulting: z.string().min(1).max(650),
  suggestedFocus: reviewFocus,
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
  accountLabel?: string;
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
    inputTokens?: number;
    outputTokens?: number;
    substitutedSections?: ('sales' | 'consulting')[];
  };
  approvedAt?: string;
  approvedAsk?: string;
};

export function newPreparation(id: string, reviewer: string, scenario: Scenario, goal: string): Preparation {
  return {
    id, reviewer, scenario, objective: goal, accountLabel: accountName, status: 'collecting', createdAt: new Date().toISOString(),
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

const numbers = (text: string) => text.toLowerCase()
      .replace(/\b(\d+(?:\.\d+)?)\s*(million|billion|thousand)\b/g, (_, amount, unit) => amount + ({ million: 'm', billion: 'b', thousand: 'k' }[unit as 'million' | 'billion' | 'thousand']))
      .match(/\$?\b\d+(?:,\d{3})*(?:\.\d+)?(?:[kmb]\b|%)?/g) ?? [];

function hasUncitedNumbers(text: string, evidence: (typeof citedText._output)['evidence']) {
  const cited = new Set(evidence.flatMap(item => numbers(item.quote)));
  return numbers(text).some(number => !cited.has(number));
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
    if (hasUncitedNumbers(content[key].text, evidence)) {
      throw new Error('A written number was missing from the cited evidence.');
    }
  }
  return content;
}

function quoteLine(snapshot: SourceRecord[], source: SourceName, prefix: string) {
  const quote = snapshot.find(item => item.source === source)?.body.split('\n').find(value => value.startsWith(prefix));
  if (!quote) throw new Error('The required synthetic source line is missing.');
  return { source, quote };
}

function incidentPolicy(snapshot: SourceRecord[], focus: ReviewFocus) {
  const approval = quoteLine(snapshot, 'incident', 'Approved customer communication');
  const date = quoteLine(snapshot, 'incident', 'Production delivery date');

  // The mock policy is keyed to explicitly recognized structured lines. A new
  // approval or an unexpected source revision needs a policy review before use.
  if (approval.quote !== 'Approved customer communication: Provide a validated remediation plan by Friday, December 18.' ||
      date.quote !== 'Production delivery date: No date has been approved for customer communication.') {
    throw new Error('The incident commitment changed. Verify the approved language before continuing.');
  }
  return {
    delivery: {
      text: 'The approved customer commitment is a validated remediation plan by Friday. A production delivery date is pending approval.',
      evidence: [approval, date],
    },
    executiveAsk: { text: reviewOptions[focus].text, evidence: [approval, date] },
  };
}

export function policyReviewedAsk(snapshot: SourceRecord[], focus: ReviewFocus) {
  return incidentPolicy(snapshot, focus).executiveAsk.text;
}

export function assembleModelDraft(input: unknown, snapshot: SourceRecord[]) {
  const { sales, consulting, suggestedFocus } = modelDraftSchema.strict().parse(input);
  const deterministic = sampleDraft(snapshot);
  const summaries = { sales, consulting };
  const substitutedSections: ('sales' | 'consulting')[] = [];
  for (const section of ['sales', 'consulting'] as const) {
    // Keep usable generated context. Replace a summary with unsupported numbers
    // using its source-derived sample, and disclose the substitution to the reviewer.
    if (hasUncitedNumbers(summaries[section], deterministic[section].evidence)) {
      summaries[section] = deterministic[section].text;
      substitutedSections.push(section);
    }
  }
  return {
    content: validateDraft({
      sales: { ...deterministic.sales, text: summaries.sales },
      consulting: { ...deterministic.consulting, text: summaries.consulting },
      ...incidentPolicy(snapshot, suggestedFocus),
    }, snapshot),
    substitutedSections,
  };
}

export function sampleDraft(snapshot: SourceRecord[]): DraftContent {
  return validateDraft({
    sales: {
      text: 'Sales wants to discuss a $4M AI expansion. Managed services has an $18M renewal at stake. Keep both figures in the internal pre-read.',
      evidence: [quoteLine(snapshot, 'opportunity', 'Commercial position')],
    },
    consulting: {
      text: 'The delivery team estimates a fix next week, subject to validation. Treat that as planning input.',
      evidence: [quoteLine(snapshot, 'engineering', 'Engineering estimate')],
    },
    ...incidentPolicy(snapshot, defaultReviewFocus),
  }, snapshot);
}

export function ownedPreparation(runs: Record<string, Preparation> | undefined, id: string, reviewer: string) {
  const run = runs?.[id];
  return run?.reviewer === reviewer ? run : undefined;
}

export function readyForDraft(run: Preparation | undefined): run is Preparation & { snapshot: SourceRecord[] } {
  return !!run && run.status === 'ready' && !!run.snapshot && !run.approvedAt;
}
