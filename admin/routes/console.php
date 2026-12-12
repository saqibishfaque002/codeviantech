<?php

use App\Models\AnalyticsEvent;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('analytics:prune {--days=90}', function () {
    $cutoff = now()->subDays(max(1, (int) $this->option('days')));
    $deleted = 0;

    // Delete in small chunks so the table is never locked for long.
    do {
        $batch = AnalyticsEvent::where('created_at', '<', $cutoff)->limit(5000)->delete();
        $deleted += $batch;
    } while ($batch > 0);

    $this->info("Pruned {$deleted} analytics events older than {$cutoff->toDateString()}.");
})->purpose('Delete raw website traffic events older than N days (default 90)');

Schedule::command('analytics:prune')->dailyAt('03:00');
