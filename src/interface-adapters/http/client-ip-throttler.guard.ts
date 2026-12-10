import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/** The HTTP request as this guard sees it: its headers and the IP of the connection. */
interface IClientIpRequest {
  readonly headers: Readonly<Record<string, string | readonly string[] | undefined>>;
  readonly ip?: string | undefined;
}

/**
 * Header with the client's IP that Cloudflare, in front of the host, writes on every request. It
 * replaces any value the client sent, so it cannot be forged; `X-Forwarded-For` can. That holds only
 * while Cloudflare is in front: on a host without it, a client could write this header itself.
 */
const CLIENT_IP_HEADER = 'cf-connecting-ip';

/**
 * The rate limit of `ThrottlerGuard`, counted per client instead of per connection. Behind the host
 * the connection comes from one of several proxies, so counting it would share one count among
 * everyone behind the same proxy. Without the header, or with it empty (local runs, tests), it counts
 * the connection's IP, so emptying the header does not open a count of its own. The app leaves
 * Express's `trust proxy` off, so that IP never comes from `X-Forwarded-For`.
 */
@Injectable()
export class ClientIpThrottlerGuard extends ThrottlerGuard {
  protected override getTracker(request: IClientIpRequest): Promise<string> {
    const header = request.headers[CLIENT_IP_HEADER];
    const clientIp = typeof header === 'string' ? header.trim() : '';
    return Promise.resolve(clientIp === '' ? (request.ip ?? 'unknown') : clientIp);
  }
}
