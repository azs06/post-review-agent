<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let totalReviews = $derived(data.projects.reduce((sum, project) => sum + project.review_count, 0));
	let totalAssets = $derived(data.projects.reduce((sum, project) => sum + project.asset_count, 0));
	let activeProjects = $derived(data.projects.filter((project) => project.review_count > 0).length);
	let confirmDeleteId = $state<string | null>(null);
</script>

<div class="space-y-6">
	{#if data.runtimeMode === 'memory'}
		<div class="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
			Local runtime is using in-memory storage. Deployment should point at D1, R2, and Cloudflare Access.
		</div>
	{/if}

	{#if data.reviewMode === 'mock'}
		<div class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
			<code class="text-xs">OPENAI_API_KEY</code> is not configured. Local preview will use mock reviews.
		</div>
	{:else if data.reviewMode === 'disabled'}
		<div class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
			<code class="text-xs">OPENAI_API_KEY</code> is not configured. Review generation will fail.
		</div>
	{/if}

	<!-- Page header -->
	<div class="flex items-center justify-between">
		<div>
			<h1 class="text-2xl font-semibold text-gray-900">Projects</h1>
			<p class="mt-1 text-sm text-gray-500">Manage your brand review workspaces.</p>
		</div>
		<a href={resolve('/projects/create')} class="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800 transition-colors">
			<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
			New Project
		</a>
	</div>

	<!-- KPI stats -->
	<div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
		<div class="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
			<p class="text-sm font-medium text-gray-500">Projects</p>
			<p class="mt-1 text-2xl font-semibold text-gray-900">{data.projects.length}</p>
		</div>
		<div class="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
			<p class="text-sm font-medium text-gray-500">Reviewed</p>
			<p class="mt-1 text-2xl font-semibold text-gray-900">{activeProjects}</p>
		</div>
		<div class="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
			<p class="text-sm font-medium text-gray-500">Brand Assets</p>
			<p class="mt-1 text-2xl font-semibold text-gray-900">{totalAssets}</p>
		</div>
		<div class="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
			<p class="text-sm font-medium text-gray-500">Reviews</p>
			<p class="mt-1 text-2xl font-semibold text-gray-900">{totalReviews}</p>
		</div>
	</div>

	<!-- Projects table -->
	<div class="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
		{#if data.projects.length === 0}
			<div class="px-6 py-12 text-center">
				<svg class="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z" /></svg>
				<h3 class="mt-2 text-sm font-semibold text-gray-900">No projects</h3>
				<p class="mt-1 text-sm text-gray-500">Get started by creating a new project.</p>
				<div class="mt-6">
					<a href={resolve('/projects/create')} class="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800">
						<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
						New Project
					</a>
				</div>
			</div>
		{:else}
			<table class="min-w-full divide-y divide-gray-200">
				<thead class="bg-gray-50">
					<tr>
						<th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Name</th>
						<th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Description</th>
						<th class="px-6 py-3 text-center text-xs font-medium uppercase tracking-wider text-gray-500">Assets</th>
						<th class="px-6 py-3 text-center text-xs font-medium uppercase tracking-wider text-gray-500">Reviews</th>
						<th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Last Updated</th>
						<th class="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">Actions</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-gray-200 bg-white">
					{#each data.projects as project (project.id)}
						<tr class="hover:bg-gray-50 transition-colors">
							<td class="whitespace-nowrap px-6 py-4">
								<a href={resolve(`/projects/${project.id}`)} class="font-medium text-gray-900 hover:text-slate-600">
									{project.name}
								</a>
							</td>
							<td class="max-w-xs truncate px-6 py-4 text-sm text-gray-500">
								{project.description}
							</td>
							<td class="whitespace-nowrap px-6 py-4 text-center text-sm text-gray-500">
								{project.asset_count}
							</td>
							<td class="whitespace-nowrap px-6 py-4 text-center text-sm text-gray-500">
								{project.review_count}
							</td>
							<td class="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
								{project.updated_at.slice(0, 10)}
							</td>
							<td class="whitespace-nowrap px-6 py-4 text-right text-sm">
								<div class="flex items-center justify-end gap-2">
									<a href={resolve(`/projects/${project.id}`)} class="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600" title="View">
										<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" /><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>
									</a>
									<a href={resolve(`/projects/${project.id}`)} class="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600" title="Edit">
										<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125" /></svg>
									</a>
									{#if confirmDeleteId === project.id}
										<form method="POST" action="?/deleteProject" class="inline">
											<input type="hidden" name="project_id" value={project.id} />
											<button type="submit" class="rounded bg-red-600 px-2 py-1 text-xs font-medium text-white hover:bg-red-700">Confirm</button>
										</form>
										<button onclick={() => (confirmDeleteId = null)} class="rounded bg-gray-200 px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-300">Cancel</button>
									{:else}
										<button onclick={() => (confirmDeleteId = project.id)} class="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600" title="Delete">
											<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" /></svg>
										</button>
									{/if}
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}
	</div>
</div>
