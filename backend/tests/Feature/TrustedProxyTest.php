<?php

namespace Tests\Feature;

use Tests\TestCase;

class TrustedProxyTest extends TestCase
{
    public function test_forwarded_headers_are_ignored_when_no_proxy_is_trusted(): void
    {
        // TRUSTED_PROXIES is unset in testing, so a spoofed X-Forwarded-For
        // must not change the client IP the app sees (rate limiters key on
        // it; trusting it blindly would let attackers rotate buckets).
        $this->getJson('/up', ['X-Forwarded-For' => '203.0.113.9']);

        $this->assertSame('127.0.0.1', request()->ip());
    }

    public function test_forwarded_headers_are_honored_from_a_trusted_proxy(): void
    {
        // TrustProxies reads config('trustedproxy.proxies') at request time,
        // so a plain config override exercises the real production path.
        config(['trustedproxy.proxies' => '127.0.0.1']);

        $this->getJson('/up', ['X-Forwarded-For' => '203.0.113.9']);

        $this->assertSame('203.0.113.9', request()->ip());
    }
}
