import { Suspense } from 'react';
import { connection } from 'next/server';
import type { Metadata } from 'next';
import { authorized } from '@/lib/access';
import { gatewayConfig } from '@/lib/gateway-config';
import { StrategicWorkspace } from './workspace';
import './strategic.css';

export const metadata: Metadata = {
  title: 'Strategic Accounts · Account Brief',
  description: 'A hypothetical Accenture systems integration scenario with synthetic records.',
};

async function Account() {
  await connection();
  return <StrategicWorkspace locked={!await authorized()} liveAI={gatewayConfig().enabled}/>;
}

export default function Page() {
  return <Suspense fallback={<main className="sa-loading"><strong>Account Brief</strong><p>Preparing the strategic account workspace…</p></main>}>
    <Account/>
  </Suspense>;
}
