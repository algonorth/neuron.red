<?php

namespace Tests\Feature;

use Tests\TestCase;

class ExampleTest extends TestCase
{
    public function test_the_root_route_identifies_the_api(): void
    {
        $this->getJson('/')
            ->assertOk()
            ->assertJson(['app' => config('app.name')]);
    }
}
