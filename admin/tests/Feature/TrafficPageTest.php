<?php

namespace Tests\Feature;

use App\Models\AnalyticsEvent;
use App\Models\Inquiry;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Tests\TestCase;

class TrafficPageTest extends TestCase
{
    use RefreshDatabase;

    private function user(string $role, bool $active = true): User
    {
        return User::factory()->create(['role' => $role, 'is_active' => $active]);
    }

    private function event(array $attributes = []): AnalyticsEvent
    {
        return AnalyticsEvent::create(array_merge([
            'event' => 'pageview',
            'visitor_id' => Str::random(32),
            'session_id' => Str::random(32),
            'path' => '/',
            'source' => 'direct',
            'device' => 'desktop',
            'browser' => 'Chrome',
            'created_at' => now(),
        ], $attributes));
    }

    protected function setUp(): void
    {
        parent::setUp();
        Cache::flush();
    }

    public function test_guest_is_redirected_to_login(): void
    {
        $this->get('/admin/traffic')->assertRedirect(route('admin.login'));
    }

    public function test_only_super_admin_can_open_the_traffic_page(): void
    {
        $this->actingAs($this->user('super_admin'))->get('/admin/traffic')->assertOk();
        $this->actingAs($this->user('admin'))->get('/admin/traffic')->assertForbidden();
        $this->actingAs($this->user('manager'))->get('/admin/traffic')->assertForbidden();
        $this->actingAs($this->user('customer'))->get('/admin/traffic')->assertRedirect();
    }

    public function test_inactive_super_admin_is_logged_out(): void
    {
        $this->actingAs($this->user('super_admin', false))->get('/admin/traffic')->assertRedirect(route('admin.login'));
        $this->assertGuest();
    }

    public function test_sidebar_link_is_shown_only_to_super_admin(): void
    {
        $this->actingAs($this->user('super_admin'))->get('/admin/dashboard')->assertSee(route('admin.traffic'), false);
        $this->actingAs($this->user('admin'))->get('/admin/dashboard')->assertDontSee(route('admin.traffic'), false);
    }

    public function test_aggregates_are_calculated_for_the_selected_range(): void
    {
        $alice = str_repeat('a', 32);
        $bob = str_repeat('b', 32);

        $this->event(['visitor_id' => $alice, 'path' => '/']);
        $this->event(['visitor_id' => $alice, 'path' => '/services']);
        $this->event(['visitor_id' => $alice, 'path' => '/contact', 'source' => 'search', 'referrer_host' => 'google.com']);
        $this->event(['visitor_id' => $bob, 'path' => '/contact', 'country' => 'PK']);
        $this->event(['visitor_id' => $alice, 'event' => 'click', 'target' => 'whatsapp', 'path' => '/contact']);
        $this->event(['visitor_id' => $bob, 'event' => 'click', 'target' => 'whatsapp', 'path' => '/contact']);
        $this->event(['visitor_id' => $bob, 'event' => 'form_submit', 'target' => 'contact_form', 'path' => '/contact']);
        // Outside the 7-day range: must not be counted.
        $this->event(['visitor_id' => str_repeat('c', 32), 'path' => '/old', 'created_at' => now()->subDays(20)]);
        Inquiry::create(['name' => 'Test', 'email' => 't@example.com', 'service' => 'Web', 'message' => 'Hi']);

        $response = $this->actingAs($this->user('super_admin'))->get('/admin/traffic?range=7d')->assertOk();

        $response->assertViewHas('totals', fn ($t) => $t['visitors'] === 2 && $t['pageviews'] === 4 && $t['clicks'] === 2);
        $response->assertViewHas('topPages', fn ($rows) => $rows->first()->path === '/contact' && (int) $rows->first()->total === 2 && !$rows->contains('path', '/old'));
        $response->assertViewHas('clicks', fn ($rows) => $rows->first()->target === 'whatsapp' && (int) $rows->first()->total === 2);
        $response->assertViewHas('funnel', fn ($f) => $f === ['visitors' => 2, 'contact_page' => 2, 'form_submits' => 1, 'inquiries' => 1]);
        $response->assertViewHas('trend', fn ($trend) => count($trend) === 7 && end($trend)['views'] === 4);
        $response->assertViewHas('live', 2);
    }

    public function test_live_count_ignores_visitors_older_than_five_minutes(): void
    {
        $this->event(['created_at' => now()->subMinutes(2)]);
        $this->event(['created_at' => now()->subMinutes(10)]);

        $this->actingAs($this->user('super_admin'))->get('/admin/traffic')->assertViewHas('live', 1);
    }

    public function test_unknown_range_falls_back_to_seven_days(): void
    {
        $this->actingAs($this->user('super_admin'))->get('/admin/traffic?range=999')->assertViewHas('range', '7d');
    }

    public function test_stored_paths_are_escaped_in_html(): void
    {
        $this->event(['path' => '/<script>alert(1)</script>']);

        $this->actingAs($this->user('super_admin'))->get('/admin/traffic')
            ->assertDontSee('<script>alert(1)</script>', false)
            ->assertSee('&lt;script&gt;alert(1)&lt;/script&gt;', false);
    }

    public function test_prune_command_deletes_only_old_events(): void
    {
        $this->event(['path' => '/old', 'created_at' => now()->subDays(91)]);
        $this->event(['path' => '/recent', 'created_at' => now()->subDays(89)]);

        $this->artisan('analytics:prune')->assertSuccessful();

        $this->assertDatabaseMissing('analytics_events', ['path' => '/old']);
        $this->assertDatabaseHas('analytics_events', ['path' => '/recent']);
    }

    public function test_prune_is_scheduled_daily(): void
    {
        $this->artisan('schedule:list')->expectsOutputToContain('analytics:prune')->assertSuccessful();
    }
}
