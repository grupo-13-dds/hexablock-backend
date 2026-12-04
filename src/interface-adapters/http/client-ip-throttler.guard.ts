import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/** The HTTP request as this guard sees it: its headers and the IP of the connection. */
interface IClientIpRequest {
  readonly headers: Readonly<Record<string, string | readonly string[] | undefined>>;
  readonly ip?: string | undefined;
}

/**
 * Header with the client's IP that Cloudflare, in front of the host, writes on every request. It
 * replaces any value the client sent, so it cannot be forged; `X-Forwarded-For` can.
 */
const CLIENT_IP_HEADER = 'cf-connecting-ip';

/**
 * The rate limit of `ThrottlerGuard`, counted per client instead of per connection. Behind the host
 * the connection comes from one of several proxies, so counting it would share one count among
 * everyone behind the same proxy. Without the header (local runs, tests) it counts the connection's IP.
 */
@Injectable()
export class ClientIpThrottlerGuard extends ThrottlerGuard {
  protected override getTracker(request: IClientIpRequest): Promise<string> {
    const clientIp = request.headers[CLIENT_IP_HEADER];
    return Promise.resolve(typeof clientIp === 'string' ? clientIp : (request.ip ?? 'unknown'));
  }
}
