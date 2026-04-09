<script lang="ts">
	import '$lib/../app.css';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import favicon from '$lib/assets/favicon.svg';

	let { data, children } = $props();
	let sidebarOpen = $state(false);
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Post Review</title>
</svelte:head>

<div class="flex h-screen bg-gray-100">
	<!-- Mobile overlay -->
	{#if sidebarOpen}
		<div class="fixed inset-0 z-30 bg-black/50 lg:hidden" onclick={() => (sidebarOpen = false)} role="presentation"></div>
	{/if}

	<!-- Sidebar -->
	<aside class="fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-slate-900 text-white transition-transform duration-200 lg:static lg:translate-x-0 {sidebarOpen ? 'translate-x-0' : '-translate-x-full'}">
		<div class="flex h-16 items-center gap-3 border-b border-slate-700 px-5">
			<div class="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-700 text-sm font-bold">PR</div>
			<a href={resolve('/projects')} class="text-base font-semibold tracking-tight">Post Review</a>
		</div>

		<nav class="flex-1 overflow-y-auto px-3 py-4">
			<div class="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Navigation</div>
			<a
				href={resolve('/projects')}
				class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors {page.url.pathname === resolve('/projects') || page.url.pathname === '/' ? 'bg-slate-800 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}"
			>
				<svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z" /></svg>
				Projects
			</a>

			{#if data.projects.length > 0}
				<div class="mb-2 mt-6 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Recent Projects</div>
				{#each data.projects.slice(0, 8) as project (project.id)}
					<a
						href={resolve(`/projects/${project.id}`)}
						class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors {page.url.pathname === resolve(`/projects/${project.id}`) ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'}"
						title={project.name}
					>
						<span class="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-slate-700 text-xs font-medium">{project.name.charAt(0).toUpperCase()}</span>
						<span class="truncate">{project.name}</span>
					</a>
				{/each}
			{/if}
		</nav>

		<div class="border-t border-slate-700 px-5 py-4">
			{#if data.userEmail}
				<div class="flex items-center gap-3">
					<span class="flex h-8 w-8 items-center justify-center rounded-full bg-slate-700 text-sm font-bold">{data.userEmail.charAt(0).toUpperCase()}</span>
					<span class="truncate text-sm text-slate-300">{data.userEmail}</span>
				</div>
			{:else}
				<span class="text-sm text-slate-400">Local mode</span>
			{/if}
		</div>
	</aside>

	<!-- Main area -->
	<div class="flex flex-1 flex-col overflow-hidden">
		<!-- Top bar -->
		<header class="flex h-16 shrink-0 items-center gap-4 border-b border-gray-200 bg-white px-6">
			<button class="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 lg:hidden" aria-label="Toggle sidebar" onclick={() => (sidebarOpen = !sidebarOpen)}>
				<svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" /></svg>
			</button>
			<div class="flex-1"></div>
			{#if data.userEmail}
				<span class="text-sm text-gray-500">{data.userEmail}</span>
			{/if}
		</header>

		<!-- Scrollable content -->
		<main class="flex-1 overflow-y-auto p-6">
			<div class="mx-auto max-w-6xl">
				{@render children()}
			</div>
		</main>
	</div>
</div>
