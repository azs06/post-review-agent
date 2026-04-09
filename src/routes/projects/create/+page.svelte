<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let values = $derived(
		form?.values ?? {
			name: '',
			website_url: '',
			description: '',
			voice_notes: '',
			do_notes: '',
			dont_notes: ''
		}
	);
</script>

<div class="space-y-6">
	<!-- Breadcrumb -->
	<nav class="flex items-center gap-2 text-sm text-gray-500">
		<a href={resolve('/projects')} class="hover:text-gray-700">Projects</a>
		<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" /></svg>
		<span class="font-medium text-gray-900">Create</span>
	</nav>

	<div class="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
		<h1 class="text-2xl font-semibold text-gray-900">Create project</h1>
		<p class="mt-1 text-sm text-gray-500">One description, a few voice notes, and up to {data.maxBrandAssets} images.</p>

		{#if form?.scope === 'create' || form?.scope === 'autofill'}
			<div class="mt-4 rounded-lg border px-4 py-3 text-sm {form.tone === 'success' ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'}">{form.message}</div>
		{/if}

		{#if form?.scope === 'autofill' && form?.sources?.length}
			<div class="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
				<p class="font-medium">Sources used for autofill</p>
				<div class="mt-2 space-y-1">
					{#each form.sources as source (source.url)}
						<a href={source.url} rel="noreferrer" target="_blank" class="block text-blue-600 underline">{source.title}</a>
					{/each}
				</div>
			</div>
		{/if}

		<form method="POST" action="?/createProject" enctype="multipart/form-data" class="mt-6 space-y-5">
			<div class="grid gap-5 sm:grid-cols-2">
				<div>
					<label for="name" class="block text-sm font-medium text-gray-700">Project name</label>
					<input id="name" name="name" placeholder="Northstar product launch" required value={values.name} class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:ring-1 focus:ring-slate-500 focus:outline-none" />
				</div>
				<div>
					<label for="website_url" class="block text-sm font-medium text-gray-700">Website URL</label>
					<input id="website_url" name="website_url" placeholder="https://example.com" type="url" value={values.website_url} class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:ring-1 focus:ring-slate-500 focus:outline-none" />
					<p class="mt-1 text-xs text-gray-500">Used to autofill from web search, site content, and logo.</p>
				</div>
			</div>

			<div>
				<label for="brand_assets" class="block text-sm font-medium text-gray-700">Brand reference images</label>
				<input id="brand_assets" accept="image/png,image/jpeg,image/webp" multiple name="brand_assets" type="file" class="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-100 file:px-4 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200" />
				<p class="mt-1 text-xs text-gray-500">PNG, JPEG, or WebP. Up to {data.maxBrandAssets} files.</p>
			</div>

			<div>
				<label for="description" class="block text-sm font-medium text-gray-700">Project description</label>
				<textarea id="description" name="description" placeholder="What is the project, who is it for, and what should reviewers care about?" required rows="3" class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:ring-1 focus:ring-slate-500 focus:outline-none">{values.description}</textarea>
			</div>

			<div class="grid gap-5 sm:grid-cols-2">
				<div>
					<label for="voice_notes" class="block text-sm font-medium text-gray-700">Voice notes</label>
					<textarea id="voice_notes" name="voice_notes" placeholder="How should the brand sound?" rows="3" class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:ring-1 focus:ring-slate-500 focus:outline-none">{values.voice_notes}</textarea>
				</div>
				<div>
					<label for="do_notes" class="block text-sm font-medium text-gray-700">Do notes</label>
					<textarea id="do_notes" name="do_notes" placeholder="Preferred themes, claims, CTAs, phrases." rows="3" class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:ring-1 focus:ring-slate-500 focus:outline-none">{values.do_notes}</textarea>
				</div>
			</div>

			<div>
				<label for="dont_notes" class="block text-sm font-medium text-gray-700">Don't notes</label>
				<textarea id="dont_notes" name="dont_notes" placeholder="Phrases, topics, tone, or visual cues to avoid." rows="3" class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:ring-1 focus:ring-slate-500 focus:outline-none">{values.dont_notes}</textarea>
			</div>

			<div class="flex items-center gap-3">
				<button formaction="?/autofillFromWebsite" formnovalidate type="submit" class="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 transition-colors">
					<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 0 0-2.455 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" /></svg>
					Autofill
				</button>
				<button type="submit" class="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800 transition-colors">
					Create project
				</button>
			</div>
		</form>
	</div>
</div>
