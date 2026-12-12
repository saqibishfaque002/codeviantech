@extends('layouts.admin')

@section('title', __('admin.traffic'))
@section('page_title', __('admin.traffic'))

@php
  $rangeLabels = ['today' => __('admin.today'), '7d' => __('admin.last_7_days'), '30d' => __('admin.last_30_days')];
  $maxViews = max(1, collect($trend)->max('views'));
@endphp

@section('content')
<div class="space-y-8">
  <!-- Range filter + live -->
  <div class="flex flex-wrap items-center justify-between gap-4">
    <div class="inline-flex rounded-xl border border-brand-line bg-slate-900/60 p-1 text-xs font-bold">
      @foreach($ranges as $r)
        <a href="{{ route('admin.traffic', ['range' => $r]) }}"
           class="px-4 py-2 rounded-lg transition-colors {{ $range === $r ? 'bg-brand-blue text-white' : 'text-slate-400 hover:text-white' }}">
          {{ $rangeLabels[$r] }}
        </a>
      @endforeach
    </div>
    <div class="inline-flex items-center gap-2 text-sm font-semibold text-emerald-400">
      <span class="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
      {{ __('admin.live_now') }}: {{ $live }}
    </div>
  </div>

  <!-- Totals -->
  <div class="grid grid-cols-2 lg:grid-cols-4 gap-6">
    @foreach([
      ['label' => __('admin.visitors'), 'value' => $totals['visitors'], 'color' => 'text-white'],
      ['label' => __('admin.sessions'), 'value' => $totals['sessions'], 'color' => 'text-cyan-400'],
      ['label' => __('admin.page_views'), 'value' => $totals['pageviews'], 'color' => 'text-blue-400'],
      ['label' => __('admin.clicks'), 'value' => $totals['clicks'], 'color' => 'text-amber-400'],
    ] as $card)
      <div class="glass-card p-6 rounded-2xl space-y-2">
        <span class="text-xs font-bold text-slate-400 uppercase tracking-wider">{{ $card['label'] }}</span>
        <div class="text-3xl font-extrabold {{ $card['color'] }}">{{ number_format($card['value']) }}</div>
      </div>
    @endforeach
  </div>

  <!-- Daily trend -->
  <div class="glass-card rounded-2xl p-6">
    <h3 class="font-heading font-extrabold text-lg text-white mb-6">{{ __('admin.daily_trend') }}</h3>
    <div class="flex items-end gap-1 h-48">
      @foreach($trend as $point)
        <div class="flex-1 h-full flex flex-col justify-end group relative" title="{{ $point['day'] }} — {{ __('admin.page_views') }}: {{ $point['views'] }}, {{ __('admin.visitors') }}: {{ $point['visitors'] }}">
          <div class="w-full rounded-t bg-brand-blue/70 group-hover:bg-brand-cyan transition-colors" style="height: {{ max(2, round($point['views'] / $maxViews * 100)) }}%"></div>
        </div>
      @endforeach
    </div>
    <div class="flex justify-between text-[11px] text-slate-500 mt-2">
      <span>{{ $trend[0]['day'] ?? '' }}</span>
      <span>{{ end($trend)['day'] ?? '' }}</span>
    </div>
  </div>

  <!-- Conversion funnel -->
  <div class="glass-card rounded-2xl p-6">
    <h3 class="font-heading font-extrabold text-lg text-white mb-6">{{ __('admin.conversion_funnel') }}</h3>
    @php $funnelBase = max(1, $funnel['visitors']); @endphp
    <div class="space-y-4">
      @foreach([
        ['label' => __('admin.visitors'), 'value' => $funnel['visitors']],
        ['label' => __('admin.visited_contact'), 'value' => $funnel['contact_page']],
        ['label' => __('admin.submitted_form'), 'value' => $funnel['form_submits']],
        ['label' => __('admin.inquiries_received'), 'value' => $funnel['inquiries']],
      ] as $step)
        <div>
          <div class="flex justify-between text-sm mb-1">
            <span class="text-slate-300">{{ $step['label'] }}</span>
            <span class="font-bold text-white">{{ number_format($step['value']) }}
              <span class="text-xs text-slate-500 font-medium">({{ round($step['value'] / $funnelBase * 100, 1) }}%)</span>
            </span>
          </div>
          <div class="h-2.5 rounded-full bg-slate-800">
            <div class="h-2.5 rounded-full bg-gradient-to-r from-brand-blue to-brand-cyan" style="width: {{ min(100, round($step['value'] / $funnelBase * 100)) }}%"></div>
          </div>
        </div>
      @endforeach
    </div>
  </div>

  <!-- Breakdown tables -->
  <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    @foreach([
      ['title' => __('admin.top_pages'), 'rows' => $topPages, 'key' => 'path'],
      ['title' => __('admin.tracked_clicks'), 'rows' => $clicks, 'key' => 'target'],
      ['title' => __('admin.traffic_sources'), 'rows' => $sources, 'key' => 'source'],
      ['title' => __('admin.top_referrers'), 'rows' => $referrers, 'key' => 'referrer_host'],
      ['title' => __('admin.countries'), 'rows' => $countries, 'key' => 'country'],
      ['title' => __('admin.campaigns'), 'rows' => $campaigns, 'key' => 'utm_campaign'],
      ['title' => __('admin.devices'), 'rows' => $devices, 'key' => 'device'],
      ['title' => __('admin.browsers'), 'rows' => $browsers, 'key' => 'browser'],
    ] as $table)
      @php $tableMax = max(1, $table['rows']->max('total')); @endphp
      <div class="glass-card rounded-2xl overflow-hidden">
        <div class="px-6 py-4 border-b border-brand-line">
          <h3 class="font-heading font-extrabold text-white">{{ $table['title'] }}</h3>
        </div>
        <ul class="divide-y divide-brand-line/60 text-sm">
          @forelse($table['rows'] as $row)
            <li class="relative px-6 py-2.5 flex justify-between gap-4">
              <div class="absolute inset-y-0 left-0 bg-brand-blue/10" style="width: {{ round($row->total / $tableMax * 100) }}%"></div>
              <span class="relative truncate text-slate-300" title="{{ $row->{$table['key']} }}">{{ $row->{$table['key']} }}</span>
              <span class="relative font-bold text-white shrink-0">{{ number_format($row->total) }}</span>
            </li>
          @empty
            <li class="px-6 py-6 text-center text-slate-500">{{ __('admin.no_data') }}</li>
          @endforelse
        </ul>
      </div>
    @endforeach
  </div>

  <p class="text-xs text-slate-500">{{ __('admin.traffic_privacy_note') }}</p>
</div>
@endsection
