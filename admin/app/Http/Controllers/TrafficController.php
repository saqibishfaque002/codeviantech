<?php

namespace App\Http\Controllers;

use App\Models\AnalyticsEvent;
use App\Models\Inquiry;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class TrafficController extends Controller
{
    private const RANGES = ['today' => 0, '7d' => 6, '30d' => 29];

    public function index(Request $request)
    {
        $range = array_key_exists($request->query('range'), self::RANGES) ? $request->query('range') : '7d';
        $from = now()->subDays(self::RANGES[$range])->startOfDay();

        $data = Cache::remember("admin.traffic.{$range}", 60, fn () => $this->aggregate($from));

        // Live count is never cached.
        $data['live'] = AnalyticsEvent::since(now()->subMinutes(5))->distinct()->count('visitor_id');

        return view('admin.traffic', $data + ['range' => $range, 'ranges' => array_keys(self::RANGES)]);
    }

    private function aggregate($from): array
    {
        $pageviews = fn () => AnalyticsEvent::since($from)->where('event', 'pageview');

        $totals = [
            'visitors' => $pageviews()->distinct()->count('visitor_id'),
            'sessions' => $pageviews()->whereNotNull('session_id')->distinct()->count('session_id'),
            'pageviews' => $pageviews()->count(),
            'clicks' => AnalyticsEvent::since($from)->where('event', 'click')->count(),
        ];

        $daily = $pageviews()
            ->selectRaw('DATE(created_at) as day, COUNT(*) as views, COUNT(DISTINCT visitor_id) as visitors')
            ->groupBy('day')->orderBy('day')->get()->keyBy('day');

        // Fill missing days with zeros so the chart has one bar per day.
        $trend = [];
        for ($day = $from->copy(); $day->lte(now()); $day->addDay()) {
            $key = $day->toDateString();
            $trend[] = [
                'day' => $key,
                'views' => (int) ($daily[$key]->views ?? 0),
                'visitors' => (int) ($daily[$key]->visitors ?? 0),
            ];
        }

        $top = fn ($query, string $column, int $limit = 10) => $query
            ->select($column, DB::raw('COUNT(*) as total'))
            ->whereNotNull($column)
            ->groupBy($column)->orderByDesc('total')->limit($limit)->get();

        $contactVisitors = $pageviews()->where('path', '/contact')->distinct()->count('visitor_id');
        $formSubmits = AnalyticsEvent::since($from)->where('event', 'form_submit')->distinct()->count('visitor_id');

        return [
            'totals' => $totals,
            'trend' => $trend,
            'topPages' => $top($pageviews(), 'path'),
            'sources' => $top($pageviews(), 'source'),
            'referrers' => $top($pageviews(), 'referrer_host'),
            'campaigns' => $top($pageviews(), 'utm_campaign'),
            'countries' => $top($pageviews(), 'country'),
            'devices' => $top($pageviews(), 'device', 5),
            'browsers' => $top($pageviews(), 'browser', 6),
            'clicks' => $top(AnalyticsEvent::since($from)->where('event', 'click'), 'target', 15),
            'funnel' => [
                'visitors' => $totals['visitors'],
                'contact_page' => $contactVisitors,
                'form_submits' => $formSubmits,
                'inquiries' => Inquiry::where('created_at', '>=', $from)->count(),
            ],
        ];
    }
}
