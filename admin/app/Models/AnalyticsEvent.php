<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AnalyticsEvent extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = [
        'event', 'visitor_id', 'session_id', 'path', 'target', 'referrer_host', 'source',
        'utm_source', 'utm_medium', 'utm_campaign', 'country', 'device', 'browser', 'created_at',
    ];

    protected function casts(): array
    {
        return ['created_at' => 'datetime'];
    }

    public function scopeSince($query, $from)
    {
        return $query->where('created_at', '>=', $from);
    }
}
