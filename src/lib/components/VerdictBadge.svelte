<script lang="ts">
	import type { ReviewVerdict } from '$lib/types';

	let { verdict }: { verdict: ReviewVerdict } = $props();

	const labels: Record<ReviewVerdict, string> = {
		approved: 'Approved',
		needs_changes: 'Needs changes',
		blocked: 'Blocked'
	};

	const styles: Record<ReviewVerdict, string> = {
		approved: 'bg-green-100 text-green-800',
		needs_changes: 'bg-amber-100 text-amber-800',
		blocked: 'bg-red-100 text-red-800'
	};
</script>

<span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium {styles[verdict]}">{labels[verdict]}</span>
