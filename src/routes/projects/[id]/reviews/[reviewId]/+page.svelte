<script lang="ts">
	import { enhance } from '$app/forms';
	import FacebookPostPreview from '$lib/components/FacebookPostPreview.svelte';
	import VerdictBadge from '$lib/components/VerdictBadge.svelte';
	import { CHECKLIST_FIELDS, PLATFORM_LABELS } from '$lib/constants';
	import { formatDate, titleCase } from '$lib/format';
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let review = $derived(data.review);
	let result = $derived(review.result_json);
	let rerunning = $state(false);

	const enhanceRerun = () => {
		rerunning = true;

		return async ({ update }: { update: () => Promise<void> }) => {
			await update();
			rerunning = false;
		};
	};
</script>

<div class="space-y-6">
	<!-- Breadcrumb -->
	<nav class="flex items-center gap-2 text-sm text-gray-500">
		<a href={resolve('/projects')} class="hover:text-gray-700">Projects</a>
		<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" /></svg>
		<a href={resolve(`/projects/${data.project.id}`)} class="hover:text-gray-700">{data.project.name}</a>
		<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" /></svg>
		<span class="font-medium text-gray-900">Review</span>
	</nav>

	<!-- Header -->
	<div class="flex flex-wrap items-start justify-between gap-4">
		<div>
			<div class="flex items-center gap-2">
				<h1 class="text-2xl font-semibold text-gray-900">{PLATFORM_LABELS[review.platform]} Review</h1>
				<VerdictBadge verdict={result.verdict} />
			</div>
			<p class="mt-1 text-sm text-gray-500">
				{formatDate(review.created_at)} &middot; {review.reviewer_email}
			</p>
		</div>
		<div class="flex items-center gap-3">
			<a href={resolve(`/projects/${data.project.id}`)} class="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50">
				<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M9 15 3 9m0 0 6-6M3 9h12a6 6 0 0 1 0 12h-3" /></svg>
				Back
			</a>
			<form method="POST" action="?/rerun" use:enhance={enhanceRerun}>
				<button
					type="submit"
					disabled={rerunning}
					aria-busy={rerunning}
					class="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors {rerunning ? 'cursor-wait opacity-80' : 'hover:bg-slate-800'}"
				>
					<svg class="h-4 w-4 {rerunning ? 'animate-spin' : ''}" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182" /></svg>
					{rerunning ? 'Re-running...' : 'Re-run Review'}
				</button>
			</form>
		</div>
	</div>

	{#if form?.message}
		<div class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{form.message}</div>
	{/if}

	<!-- Summary stats row -->
	<div class="grid grid-cols-3 gap-4">
		<div class="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
			<p class="text-sm font-medium text-gray-500">Issues</p>
			<p class="mt-1 text-2xl font-semibold text-gray-900">{result.issues.length}</p>
		</div>
		<div class="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
			<p class="text-sm font-medium text-gray-500">Original Length</p>
			<p class="mt-1 text-2xl font-semibold text-gray-900">{review.caption.length}</p>
		</div>
		<div class="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
			<p class="text-sm font-medium text-gray-500">Rewrite Length</p>
			<p class="mt-1 text-2xl font-semibold text-gray-900">{result.suggested_caption.length}</p>
		</div>
	</div>

	<!-- Summary -->
	<div class="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
		<h2 class="text-lg font-semibold text-gray-900">Summary</h2>
		<p class="mt-2 text-sm leading-relaxed text-gray-600">{result.summary}</p>
	</div>

	<div class="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<h2 class="text-lg font-semibold text-gray-900">Visual Review</h2>
			<span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium {result.visual_feedback?.assessed ? 'bg-sky-100 text-sky-800' : 'bg-gray-100 text-gray-600'}">
				{result.visual_feedback?.assessed ? 'Images assessed' : 'No visual assessment'}
			</span>
		</div>
		<p class="mt-2 text-sm leading-relaxed text-gray-600">
			{result.visual_feedback?.summary || 'This review was generated before explicit visual feedback was stored.'}
		</p>
		{#if result.visual_feedback?.observations?.length}
			<ul class="mt-4 space-y-2">
				{#each result.visual_feedback.observations as observation, index (index)}
					<li class="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-700">{observation}</li>
				{/each}
			</ul>
		{/if}
	</div>

	<!-- Checklist -->
	<div class="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
		<h2 class="text-lg font-semibold text-gray-900">Checklist</h2>
		<div class="mt-4 grid gap-3 sm:grid-cols-5">
			{#each CHECKLIST_FIELDS as [key, label] (key)}
				{@const status = result.checklist[key]}
				<div class="rounded-lg border border-gray-200 p-4 text-center">
					<p class="text-xs font-medium uppercase tracking-wider text-gray-500">{label}</p>
					<div class="mt-2">
						<span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium
							{status === 'pass' ? 'bg-green-100 text-green-800' : status === 'watch' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'}">
							{titleCase(status)}
						</span>
					</div>
				</div>
			{/each}
		</div>
	</div>

	<!-- Post preview: Original vs Suggested -->
	<div class="grid gap-6 lg:grid-cols-2">
		<div>
			<h3 class="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-500">Original Caption</h3>
			<FacebookPostPreview
				projectName={data.project.name}
				caption={review.caption}
				imageUrl={review.post_image_key ? resolve(`/projects/${data.project.id}/reviews/${review.id}/image`) : undefined}
				timestamp={formatDate(review.created_at)}
			/>
		</div>
		<div>
			<h3 class="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-500">Suggested Caption</h3>
			<FacebookPostPreview
				projectName={data.project.name}
				caption={result.suggested_caption}
				imageUrl={review.post_image_key ? resolve(`/projects/${data.project.id}/reviews/${review.id}/image`) : undefined}
				timestamp={formatDate(review.created_at)}
			/>
		</div>
	</div>

	<!-- Issues -->
	<div class="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
		<h2 class="text-lg font-semibold text-gray-900">Issues</h2>
		{#if result.issues.length === 0}
			<p class="mt-3 text-sm text-gray-500">No blocking issues identified.</p>
		{:else}
			<div class="mt-4 divide-y divide-gray-200">
				{#each result.issues as issue, i (i)}
					<div class="py-4 first:pt-0 last:pb-0">
						<div class="flex items-center gap-3">
							<span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium
								{issue.severity === 'high' ? 'bg-red-100 text-red-800' : issue.severity === 'medium' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}">
								{titleCase(issue.severity)}
							</span>
							<span class="text-sm font-semibold text-gray-900">{issue.category}</span>
						</div>
						<p class="mt-2 text-sm text-gray-600">{issue.message}</p>
						<p class="mt-1 text-sm text-gray-500"><span class="font-medium text-gray-700">Fix:</span> {issue.fix}</p>
					</div>
				{/each}
			</div>
		{/if}
	</div>
</div>
