<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Raw website traffic events written by the Next.js site (src/app/api/track/route.ts).
 * Raw rows are pruned after 90 days by `php artisan analytics:prune`.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('analytics_events', function (Blueprint $table) {
            $table->id();
            $table->string('event', 16);                 // pageview | click | form_submit
            $table->char('visitor_id', 32);              // sha256(ip + ua + daily salt), truncated — no raw IP stored
            $table->char('session_id', 32)->nullable();
            $table->string('path', 255);
            $table->string('target', 64)->nullable();    // click label, e.g. whatsapp, phone, cta_contact
            $table->string('referrer_host', 120)->nullable();
            $table->string('source', 24);                // google | direct | social | referral | campaign ...
            $table->string('utm_source', 64)->nullable();
            $table->string('utm_medium', 64)->nullable();
            $table->string('utm_campaign', 64)->nullable();
            $table->char('country', 2)->nullable();
            $table->string('device', 10);                // desktop | mobile | tablet
            $table->string('browser', 20);
            $table->timestamp('created_at')->useCurrent();

            $table->index('created_at');
            $table->index(['event', 'created_at']);
            $table->index(['path', 'created_at']);
            $table->index(['visitor_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('analytics_events');
    }
};
