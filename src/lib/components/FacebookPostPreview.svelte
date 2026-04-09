<script lang="ts">
	let {
		projectName,
		caption,
		imageUrl,
		timestamp
	}: {
		projectName: string;
		caption: string;
		imageUrl?: string;
		timestamp?: string;
	} = $props();

	let initial = $derived(projectName.charAt(0).toUpperCase());
</script>

<div class="overflow-hidden rounded-lg border border-gray-300 bg-white shadow-sm">
	<!-- Header: avatar + name + timestamp -->
	<div class="flex items-center gap-3 px-4 pt-3 pb-2">
		<div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
			{initial}
		</div>
		<div class="min-w-0">
			<p class="truncate text-[15px] font-semibold text-gray-900">{projectName}</p>
			<div class="flex items-center gap-1 text-xs text-gray-500">
				{#if timestamp}
					<span>{timestamp}</span>
					<span>&middot;</span>
				{/if}
				<!-- Globe icon for "Public" -->
				<svg class="h-3 w-3" fill="currentColor" viewBox="0 0 16 16">
					<path d="M8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0ZM1.5 8a6.5 6.5 0 0 1 .862-3.237l.46.46c-.23.392-.42.81-.565 1.248a9.5 9.5 0 0 0-.398 2.06A6.471 6.471 0 0 1 1.5 8Zm.898 3.14a6.47 6.47 0 0 0 2.772 2.54c-.258-.592-.462-1.26-.606-1.986a12 12 0 0 1-1.14-.075 9.4 9.4 0 0 1-1.026-.48ZM8 14.5c-.71 0-1.393-.12-2.03-.34.167.71.388 1.336.658 1.856A6.48 6.48 0 0 0 8 14.5Zm3.03-1.516a6.47 6.47 0 0 0 2.573-2.358 9.3 9.3 0 0 1-1.006.449c-.13.047-.264.09-.4.13-.157.736-.37 1.409-.636 2-.18.02-.352.03-.531.03v-.251ZM14.5 8a6.5 6.5 0 0 1-.973 3.407c.122-.43.218-.88.285-1.346a9.5 9.5 0 0 0 .188-1.882c0-.175-.004-.348-.013-.52A6.48 6.48 0 0 1 14.5 8Zm-.968-3.238A6.47 6.47 0 0 0 8 1.5c.71 0 1.393.12 2.03.34-.167-.71-.388-1.336-.658-1.856a6.47 6.47 0 0 0-2.744 1.516A6.47 6.47 0 0 0 4.055 3.86c.258.592.463 1.26.606 1.986.37-.035.75-.058 1.14-.075.34-.16.695-.279 1.026-.48a6.48 6.48 0 0 1 2.173-.47Z" />
				</svg>
			</div>
		</div>
	</div>

	<!-- Caption text -->
	<div class="px-4 pb-3">
		<p class="whitespace-pre-wrap text-[15px] leading-snug text-gray-900">{caption}</p>
	</div>

	<!-- Post image -->
	{#if imageUrl}
		<div class="border-t border-gray-200">
			<img
				src={imageUrl}
				alt="Post creative"
				class="w-full object-contain bg-gray-100"
			/>
		</div>
	{/if}

	<!-- Decorative action bar: Like / Comment / Share -->
	<div class="border-t border-gray-200 px-2 py-1">
		<div class="grid grid-cols-3">
			<button type="button" disabled class="flex items-center justify-center gap-2 rounded-md py-2 text-sm font-medium text-gray-500">
				<svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
					<path stroke-linecap="round" stroke-linejoin="round" d="M6.633 10.25c.806 0 1.533-.446 2.031-1.08a9.041 9.041 0 0 1 2.861-2.4c.723-.384 1.35-.956 1.653-1.715a4.498 4.498 0 0 0 .322-1.672V3.25a.75.75 0 0 1 .75-.75 2.25 2.25 0 0 1 2.25 2.25c0 1.152-.26 2.243-.723 3.218-.266.558.107 1.282.725 1.282h3.126c1.026 0 1.945.694 2.054 1.715.045.422.068.85.068 1.285a11.95 11.95 0 0 1-2.649 7.521c-.388.482-.987.729-1.605.729H14.23c-.483 0-.964-.078-1.423-.23l-3.114-1.04a4.501 4.501 0 0 0-1.423-.23H5.904m.729-7.805a3 3 0 0 0-2.066.851L2.25 12.012v6.526c0 .414.336.75.75.75h1.404a.75.75 0 0 0 .75-.75v-.526a3 3 0 0 1 1.48-2.583" />
				</svg>
				Like
			</button>
			<button type="button" disabled class="flex items-center justify-center gap-2 rounded-md py-2 text-sm font-medium text-gray-500">
				<svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
					<path stroke-linecap="round" stroke-linejoin="round" d="M12 20.25c4.97 0 9-3.694 9-8.25s-4.03-8.25-9-8.25S3 7.444 3 12c0 2.104.859 4.023 2.273 5.48.432.447.74 1.04.586 1.641a4.483 4.483 0 0 1-.923 1.785A5.969 5.969 0 0 0 6 21c1.282 0 2.47-.402 3.445-1.087.81.22 1.668.337 2.555.337Z" />
				</svg>
				Comment
			</button>
			<button type="button" disabled class="flex items-center justify-center gap-2 rounded-md py-2 text-sm font-medium text-gray-500">
				<svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
					<path stroke-linecap="round" stroke-linejoin="round" d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.935-2.186 2.25 2.25 0 0 0-3.935 2.186Z" />
				</svg>
				Share
			</button>
		</div>
	</div>
</div>
