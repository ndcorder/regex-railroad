<script lang="ts">
	let copied = $state(false);

	async function share() {
		await navigator.clipboard.writeText(window.location.href);
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}
</script>

<button
	data-testid="share-button"
	onclick={share}
	class="rounded border px-2 py-1 text-sm"
	style="border-color: var(--color-border); background: var(--color-surface); color: var(--color-text);"
	aria-label="Share URL"
>
	{copied ? 'Copied!' : 'Share'}
</button>
