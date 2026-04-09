<script lang="ts">
	import { CHECKLIST_FIELDS, PLATFORM_LABELS } from '$lib/constants';
	import { formatDate, titleCase } from '$lib/format';
	import VerdictBadge from '$lib/components/VerdictBadge.svelte';
	import type { ReviewRecord } from '$lib/types';

	let { review }: { review: ReviewRecord } = $props();
</script>

<article class="rounded-lg border border-gray-200 bg-white p-5 shadow-sm space-y-4">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex flex-wrap items-center gap-2">
			<VerdictBadge verdict={review.result_json.verdict} />
			<span class="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">{PLATFORM_LABELS[review.platform]}</span>
			<span class="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">{formatDate(review.created_at)}</span>
		</div>
		<span class="text-sm text-gray-500">{review.reviewer_email}</span>
	</div>

	<div class="grid grid-cols-3 gap-3">
		<div class="rounded-lg bg-gray-50 p-3">
			<span class="block text-xs text-gray-500">Issues</span>
			<strong class="text-lg text-gray-900">{review.result_json.issues.length}</strong>
		</div>
		<div class="rounded-lg bg-gray-50 p-3">
			<span class="block text-xs text-gray-500">Original</span>
			<strong class="text-lg text-gray-900">{review.caption.length}</strong>
		</div>
		<div class="rounded-lg bg-gray-50 p-3">
			<span class="block text-xs text-gray-500">Rewrite</span>
			<strong class="text-lg text-gray-900">{review.result_json.suggested_caption.length}</strong>
		</div>
	</div>

	<div>
		<h3 class="text-sm font-semibold text-gray-900">Summary</h3>
		<p class="mt-1 text-sm text-gray-600">{review.result_json.summary}</p>
	</div>

	<div>
		<h3 class="text-sm font-semibold text-gray-900">Visual Review</h3>
		<p class="mt-1 text-sm text-gray-600">
			{review.result_json.visual_feedback?.summary || 'Stored review does not include explicit visual feedback.'}
		</p>
		{#if review.result_json.visual_feedback?.observations?.length}
			<ul class="mt-2 space-y-2">
				{#each review.result_json.visual_feedback.observations as observation, index (index)}
					<li class="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">{observation}</li>
				{/each}
			</ul>
		{/if}
	</div>

	<div class="grid gap-4 lg:grid-cols-2">
		<div>
			<h3 class="text-sm font-semibold text-gray-900">Original</h3>
			<pre class="mt-1 whitespace-pre-wrap rounded-lg bg-gray-50 p-3 text-sm text-gray-700">{review.caption}</pre>
		</div>
		<div>
			<h3 class="text-sm font-semibold text-gray-900">Suggested</h3>
			<pre class="mt-1 whitespace-pre-wrap rounded-lg bg-gray-50 p-3 text-sm text-gray-700">{review.result_json.suggested_caption}</pre>
		</div>
	</div>

	<div class="grid gap-4 lg:grid-cols-2">
		<div>
			<h3 class="text-sm font-semibold text-gray-900">Issues</h3>
			{#if review.result_json.issues.length === 0}
				<p class="mt-1 text-sm text-gray-500">No blocking issues.</p>
			{:else}
				<ul class="mt-2 space-y-2">
					{#each review.result_json.issues as issue, index (index)}
						<li class="rounded-lg bg-gray-50 p-3">
							<div class="flex items-center gap-2 mb-1">
								<span class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium {issue.severity === 'high' ? 'bg-red-100 text-red-800' : issue.severity === 'medium' ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'}">{titleCase(issue.severity)}</span>
								<strong class="text-sm text-gray-900">{issue.category}</strong>
							</div>
							<p class="text-sm text-gray-600">{issue.message}</p>
							<p class="mt-1 text-sm text-gray-500"><span class="font-medium text-gray-700">Fix:</span> {issue.fix}</p>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
		<div>
			<h3 class="text-sm font-semibold text-gray-900">Checklist</h3>
			<div class="mt-2 space-y-2">
				{#each CHECKLIST_FIELDS as [key, label] (key)}
					{@const status = review.result_json.checklist[key]}
					<div class="flex items-center justify-between rounded-lg bg-gray-50 p-3">
						<span class="text-sm text-gray-700">{label}</span>
						<span class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium {status === 'pass' ? 'bg-green-100 text-green-800' : status === 'watch' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'}">{titleCase(status)}</span>
					</div>
				{/each}
			</div>
		</div>
	</div>
</article>
