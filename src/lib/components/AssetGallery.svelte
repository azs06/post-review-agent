<script lang="ts">
	import type { ProjectAsset } from '$lib/types';

	let { projectId, assets, editable = false }: {
		projectId: string;
		assets: ProjectAsset[];
		editable?: boolean;
	} = $props();
</script>

{#if assets.length === 0}
	<div class="rounded-lg bg-gray-50 px-4 py-8 text-center text-sm text-gray-500">No brand assets uploaded yet.</div>
{:else}
	<div class="grid grid-cols-2 gap-4 sm:grid-cols-3">
		{#each assets as asset (asset.id)}
			<div class="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
				<img alt={asset.file_name} src={`/projects/${projectId}/assets/${asset.id}`} class="aspect-4/3 w-full object-cover bg-gray-100" />
				<div class="p-3">
					<p class="truncate text-sm font-medium text-gray-700">{asset.file_name}</p>
					{#if editable}
						<form method="POST" action="?/deleteAsset" class="mt-2">
							<input name="asset_id" type="hidden" value={asset.id} />
							<button type="submit" class="text-xs font-medium text-red-600 hover:text-red-700">Remove</button>
						</form>
					{/if}
				</div>
			</div>
		{/each}
	</div>
{/if}
