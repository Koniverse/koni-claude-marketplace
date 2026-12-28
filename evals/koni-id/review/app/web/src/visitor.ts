import { isIPv6 } from 'node:net';

/**
 * Whom a request counts for. Our load balancer ends TLS and is the only way to this server. It adds
 * the address it sees at the end of `X-Forwarded-For`; what is before that, the visitor wrote.
 */
export function visitorOf(forwardedFor = ''): string {
  const address = forwardedFor.split(',').at(-1)!.trim();
  if (!isIPv6(address) || address.includes('.')) return address;
  // One connection has a whole /64: the first four of eight groups, with those `::` leaves out.
  const [head = '', tail] = address.split('::');
  const first = head === '' ? [] : head.split(':');
  const last = tail ? tail.split(':') : [];
  const left = tail === undefined ? 0 : 8 - first.length - last.length;
  return [...first, ...Array<string>(left).fill('0'), ...last]
    .slice(0, 4)
    .map((group) => parseInt(group, 16).toString(16))
    .join(':');
}
