<script lang="ts">
	let toasts = $state<{ id: number; message: string; leaving: boolean }[]>([]);
	let nextId = 0;

	export function show(message: string, duration = 2500) {
		const id = nextId++;
		toasts.push({ id, message, leaving: false });
		setTimeout(() => {
			const t = toasts.find((t) => t.id === id);
			if (t) t.leaving = true;
			setTimeout(() => {
				toasts = toasts.filter((t) => t.id !== id);
			}, 200);
		}, duration);
	}
</script>

{#if toasts.length > 0}
	<div class="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
		{#each toasts as toast (toast.id)}
			<div
				class="rounded-lg px-4 py-2 text-sm font-medium shadow-lg"
				style="
					background: var(--color-text);
					color: var(--color-bg);
					animation: {toast.leaving ? 'toast-out 0.2s ease forwards' : 'toast-in 0.25s ease'};
				"
			>
				{toast.message}
			</div>
		{/each}
	</div>
{/if}