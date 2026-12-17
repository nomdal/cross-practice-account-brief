import type { NextConfig } from 'next';
import { withWorkflow } from 'workflow/next';
const config: NextConfig = { cacheComponents: true, outputFileTracingIncludes: { '/*': ['./fixtures/noah-bank-llc/engineering.md'] }, partialPrefetching: true, poweredByHeader: false, devIndicators: false };
export default withWorkflow(config);
