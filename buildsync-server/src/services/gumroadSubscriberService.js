import { validGumroadId } from './gumroadBilling.js';
export async function fetchVerifiedGumroadSubscriber(id, { token = process.env.GUMROAD_ACCESS_TOKEN, fetchImpl = fetch } = {}) {
  if (!token) throw new Error('GUMROAD_NOT_CONFIGURED');
  if (!validGumroadId(id)) throw new Error('INVALID_GUMROAD_SUBSCRIPTION_ID');
  const response = await fetchImpl(new URL(`https://api.gumroad.com/v2/subscribers/${encodeURIComponent(id)}`), {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }, signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`GUMROAD_API_HTTP_${response.status}`);
  const body = await response.json();
  if (body.success !== true || body.subscriber?.id !== id) throw new Error('GUMROAD_SUBSCRIBER_NOT_VERIFIED');
  return body.subscriber;
}
