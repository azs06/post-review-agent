<script lang="ts">
	import AssetGallery from '$lib/components/AssetGallery.svelte';
	import VerdictBadge from '$lib/components/VerdictBadge.svelte';
	import { PLATFORM_OPTIONS, PLATFORM_LABELS } from '$lib/constants';
	import { formatDate } from '$lib/format';
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let profileValues = $derived(
		form?.values ?? {
			name: data.project.name,
			website_url: data.project.website_url,
			description: data.project.description,
			voice_notes: data.project.voice_notes,
			do_notes: data.project.do_notes,
			dont_notes: data.project.dont_notes
		}
	);

	let latestReview = $derived(data.reviews[0] ?? null);
	let blockedCount = $derived(data.reviews.filter((review) => review.result_json.verdict === 'blocked').length);
	let needsChangesCount = $derived(
		data.reviews.filter((review) => review.result_json.verdict === 'needs_changes').length
	);

	let showProfile = $state(false);
</script>

<div class="space-y-6">
	<!-- Breadcrumb -->
	<nav class="flex items-center gap-2 text-sm text-gray-500">
		<a href={resolve('/projects')} class="hover:text-gray-700">Projects</a>
		<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" /></svg>
		<span class="text-gray-900 font-medium">{data.project.name}</span>
	</nav>

	{#if data.runtimeMode === 'memory'}
		<div class="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">Running against in-memory local runtime.</div>
	{/if}

	{#if data.reviewMode === 'mock'}
		<div class="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"><code class="text-xs">OPENAI_API_KEY</code> missing. Using mock reviews.</div>
	{:else if data.reviewMode === 'disabled'}
		<div class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"><code class="text-xs">OPENAI_API_KEY</code> missing. Reviews won't run.</div>
	{/if}

	<!-- Page header -->
	<div class="flex flex-wrap items-start justify-between gap-4">
		<div>
			<h1 class="text-2xl font-semibold text-gray-900">{data.project.name}</h1>
			<p class="mt-1 max-w-2xl text-sm text-gray-500">{data.project.description}</p>
		</div>
		<div class="flex items-center gap-3">
			{#if data.project.website_url}
				<a href={data.project.website_url} rel="noreferrer" target="_blank" class="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50">
					<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" /></svg>
					Website
				</a>
			{/if}
			<button onclick={() => (showProfile = !showProfile)} class="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50">
				<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" /><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>
				{showProfile ? 'Hide Settings' : 'Settings'}
			</button>
		</div>
	</div>

	<!-- KPI stats row -->
	<div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
		<div class="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
			<p class="text-sm font-medium text-gray-500">Assets</p>
			<p class="mt-1 text-2xl font-semibold text-gray-900">{data.assets.length}</p>
		</div>
		<div class="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
			<p class="text-sm font-medium text-gray-500">Reviews</p>
			<p class="mt-1 text-2xl font-semibold text-gray-900">{data.reviews.length}</p>
		</div>
		<div class="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
			<p class="text-sm font-medium text-gray-500">Needs Changes</p>
			<p class="mt-1 text-2xl font-semibold text-amber-600">{needsChangesCount}</p>
		</div>
		<div class="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
			<p class="text-sm font-medium text-gray-500">Blocked</p>
			<p class="mt-1 text-2xl font-semibold text-red-600">{blockedCount}</p>
		</div>
	</div>

	<!-- Collapsible profile / settings section -->
	{#if showProfile}
		<div class="space-y-6">
			<!-- Profile form -->
			<div class="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
				<h2 class="text-lg font-semibold text-gray-900">Project Settings</h2>
				<p class="mt-1 text-sm text-gray-500">Update your brand profile and reference materials.</p>

				{#if form?.scope === 'profile'}
					<div class="mt-4 rounded-lg border px-4 py-3 text-sm {form.tone === 'success' ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'}">{form.message}</div>
				{/if}

				<form method="POST" action="?/saveProfile" enctype="multipart/form-data" class="mt-6 space-y-5">
					<div class="grid gap-5 sm:grid-cols-2">
						<div>
							<label for="name" class="block text-sm font-medium text-gray-700">Project name</label>
							<input id="name" name="name" required value={profileValues.name} class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:ring-1 focus:ring-slate-500 focus:outline-none" />
						</div>
						<div>
							<label for="website_url" class="block text-sm font-medium text-gray-700">Website URL</label>
							<input id="website_url" name="website_url" type="url" value={profileValues.website_url} class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:ring-1 focus:ring-slate-500 focus:outline-none" />
						</div>
					</div>

					<div>
						<label for="brand_assets" class="block text-sm font-medium text-gray-700">Add brand assets</label>
						<input id="brand_assets" accept="image/png,image/jpeg,image/webp" multiple name="brand_assets" type="file" class="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-100 file:px-4 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200" />
						<p class="mt-1 text-xs text-gray-500">Up to {data.maxBrandAssets} images (PNG, JPEG, WebP)</p>
					</div>

					<div>
						<label for="description" class="block text-sm font-medium text-gray-700">Description</label>
						<textarea id="description" name="description" required rows="3" class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:ring-1 focus:ring-slate-500 focus:outline-none">{profileValues.description}</textarea>
					</div>

					<div class="grid gap-5 sm:grid-cols-2">
						<div>
							<label for="voice_notes" class="block text-sm font-medium text-gray-700">Voice notes</label>
							<textarea id="voice_notes" name="voice_notes" rows="3" class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:ring-1 focus:ring-slate-500 focus:outline-none">{profileValues.voice_notes}</textarea>
						</div>
						<div>
							<label for="do_notes" class="block text-sm font-medium text-gray-700">Do notes</label>
							<textarea id="do_notes" name="do_notes" rows="3" class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:ring-1 focus:ring-slate-500 focus:outline-none">{profileValues.do_notes}</textarea>
						</div>
					</div>

					<div>
						<label for="dont_notes" class="block text-sm font-medium text-gray-700">Don't notes</label>
						<textarea id="dont_notes" name="dont_notes" rows="3" class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:ring-1 focus:ring-slate-500 focus:outline-none">{profileValues.dont_notes}</textarea>
					</div>

					<div>
						<button type="submit" class="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800 transition-colors">Save profile</button>
					</div>
				</form>
			</div>

			<!-- Brand assets -->
			<div class="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
				<div class="flex items-center justify-between">
					<div>
						<h2 class="text-lg font-semibold text-gray-900">Brand Assets</h2>
						<p class="mt-1 text-sm text-gray-500">Reference images used for scoring tone, fit, and visual consistency.</p>
					</div>
					<span class="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">{data.assets.length} active</span>
				</div>
				<div class="mt-4">
					<AssetGallery assets={data.assets} editable projectId={data.project.id} />
				</div>
			</div>

			<!-- Guidance snapshot -->
			<div class="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
				<h2 class="text-lg font-semibold text-gray-900">Guidance Snapshot</h2>
				<p class="mt-1 text-sm text-gray-500">Direction the reviewer prompt is using.</p>
				<div class="mt-4 grid gap-4 sm:grid-cols-2">
					{#if data.project.website_url}
						<div class="rounded-lg bg-gray-50 p-4">
							<h3 class="text-sm font-medium text-gray-700">Website</h3>
							<a href={data.project.website_url} target="_blank" rel="noreferrer" class="mt-1 text-sm text-slate-600 underline">{data.project.website_url}</a>
						</div>
					{/if}
					<div class="rounded-lg bg-gray-50 p-4">
						<h3 class="text-sm font-medium text-gray-700">Voice</h3>
						<p class="mt-1 whitespace-pre-wrap text-sm text-gray-500">{data.project.voice_notes || 'Not set'}</p>
					</div>
					<div class="rounded-lg bg-gray-50 p-4">
						<h3 class="text-sm font-medium text-gray-700">Do</h3>
						<p class="mt-1 whitespace-pre-wrap text-sm text-gray-500">{data.project.do_notes || 'Not set'}</p>
					</div>
					<div class="rounded-lg bg-gray-50 p-4">
						<h3 class="text-sm font-medium text-gray-700">Don't</h3>
						<p class="mt-1 whitespace-pre-wrap text-sm text-gray-500">{data.project.dont_notes || 'Not set'}</p>
					</div>
				</div>
			</div>
		</div>
	{/if}

	<!-- New review form -->
	<div class="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
		<h2 class="text-lg font-semibold text-gray-900">New Review</h2>
		<p class="mt-1 text-sm text-gray-500">Submit a draft post for AI-powered brand review.</p>

		{#if form?.scope === 'review'}
			<div class="mt-4 rounded-lg border px-4 py-3 text-sm {form.tone === 'success' ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'}">{form.message}</div>
		{/if}

		<form method="POST" action="?/review" enctype="multipart/form-data" class="mt-6 space-y-5">
			<div class="grid gap-5 sm:grid-cols-3">
				<div>
					<label for="platform" class="block text-sm font-medium text-gray-700">Platform</label>
					<select id="platform" name="platform" class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:ring-1 focus:ring-slate-500 focus:outline-none">
						{#each PLATFORM_OPTIONS as option (option)}
							<option value={option}>{PLATFORM_LABELS[option]}</option>
						{/each}
					</select>
				</div>
				<div class="sm:col-span-2">
					<label for="post_image" class="block text-sm font-medium text-gray-700">Post image (optional)</label>
					<input id="post_image" accept="image/png,image/jpeg,image/webp" name="post_image" type="file" class="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-100 file:px-4 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200" />
				</div>
			</div>

			<div>
				<label for="caption" class="block text-sm font-medium text-gray-700">Caption</label>
				<textarea id="caption" name="caption" required rows="4" placeholder="Paste the draft post here…" class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:ring-1 focus:ring-slate-500 focus:outline-none"></textarea>
			</div>

			<div>
				<button type="submit" class="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800 transition-colors">
					<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" /></svg>
					Run Review
				</button>
			</div>
		</form>
	</div>

	<!-- Reviews table -->
	<div class="rounded-lg border border-gray-200 bg-white shadow-sm">
		<div class="border-b border-gray-200 px-6 py-4">
			<h2 class="text-lg font-semibold text-gray-900">Review History</h2>
			<p class="mt-1 text-sm text-gray-500">All verdicts, issues, and rewrites stored under this project.</p>
		</div>

		{#if data.reviews.length === 0}
			<div class="px-6 py-12 text-center">
				<svg class="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25ZM6.75 12h.008v.008H6.75V12Zm0 3h.008v.008H6.75V15Zm0 3h.008v.008H6.75V18Z" /></svg>
				<h3 class="mt-2 text-sm font-semibold text-gray-900">No reviews yet</h3>
				<p class="mt-1 text-sm text-gray-500">Submit your first draft from the form above.</p>
			</div>
		{:else}
			<table class="min-w-full divide-y divide-gray-200">
				<thead class="bg-gray-50">
					<tr>
						<th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Date</th>
						<th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Platform</th>
						<th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Verdict</th>
						<th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Caption</th>
						<th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Reviewer</th>
						<th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Issues</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-gray-200 bg-white">
					{#each data.reviews as review (review.id)}
						<tr class="hover:bg-gray-50 transition-colors cursor-pointer" onclick={() => { window.location.href = resolve(`/projects/${data.project.id}/reviews/${review.id}`); }}>
							<td class="whitespace-nowrap px-6 py-4 text-sm text-gray-500">{formatDate(review.created_at)}</td>
							<td class="whitespace-nowrap px-6 py-4 text-sm text-gray-900">{PLATFORM_LABELS[review.platform]}</td>
							<td class="whitespace-nowrap px-6 py-4"><VerdictBadge verdict={review.result_json.verdict} /></td>
							<td class="max-w-xs truncate px-6 py-4 text-sm text-gray-500">{review.caption}</td>
							<td class="whitespace-nowrap px-6 py-4 text-sm text-gray-500">{review.reviewer_email}</td>
							<td class="whitespace-nowrap px-6 py-4 text-sm text-gray-500">{review.result_json.issues.length}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}
	</div>
</div>
