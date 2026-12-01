<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    /**
     * Make the next request count as coming from the SPA's origin, so
     * Sanctum's statefulApi() treats it as a cookie/session client. Without
     * this, test requests have no Referer and exercise the bearer-token
     * (sessionless) branch of the controllers.
     */
    protected function asSpa(): static
    {
        config(['sanctum.stateful' => ['localhost:5180']]);

        return $this->withHeader('Referer', 'http://localhost:5180');
    }
}
