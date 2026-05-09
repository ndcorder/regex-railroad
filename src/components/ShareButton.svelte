<script lang="ts">
	interface Props {
		toast?: (msg: string) => void;
	}
	let { toast }: Props = $props();

	async function share() {
		await navigator.clipboard.writeText(window.location.href);
		toast?.('Link copied to clipboard');
	}
</script>

<button
	data-testid="share-button"
	onclick={share}
	class="rounded-lg border px-2.5 py-1.5 text-sm transition-colors"
	style="border-color: var(--color-border); background: var(--color-surface); color: var(--color-text);"
	aria-label="Share URL"
>
	<span class="flex items-center gap-1.5">
		<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
			<path d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" stroke-linecap="round" stroke-linejoin="round" />
		</svg>
		Share
	</span>
</button>