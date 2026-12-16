const records = {
  opportunity: {
    account: 'northwind', source: 'opportunity', title: 'Executive meeting commercial context',
    recordId: 'OPP-7041', revision: '9', asOf: '2026-12-16T15:00:00Z',
    body: 'Commercial position: Sales wants to advance the $4M AI expansion opportunity. The $18M managed services renewal is approaching.\nAccount owner: Global account partner. Commercial amounts are internal.',
  },
  incident: {
    account: 'northwind', source: 'incident', title: 'Customer communication approval',
    recordId: 'INC-8822', revision: '17', asOf: '2026-12-16T17:00:00Z',
    body: 'Incident status: Open. Managed Services owns recovery.\nApproved customer communication: Provide a validated remediation plan by Friday, December 18.\nProduction delivery date: No date has been approved for customer communication.',
  },
};

export function responseFor(source, { account, scenario, attempt }) {
  if (account !== 'northwind' || !Object.hasOwn(records, source) ||
      !['healthy', 'recoverable', 'persistent'].includes(scenario) || !/^[1-4]$/.test(attempt ?? '')) {
    return new Response(null, { status: 400 });
  }
  // Workflow supplies the attempt. Replaying a request gives the same result on any replica.
  if (source === 'incident' && (scenario === 'persistent' || (scenario === 'recoverable' && Number(attempt) <= 2))) {
    return new Response(null, { status: 503, headers: { 'Retry-After': '2', 'Cache-Control': 'no-store' } });
  }
  return Response.json(records[source], { headers: { 'Cache-Control': 'no-store' } });
}
