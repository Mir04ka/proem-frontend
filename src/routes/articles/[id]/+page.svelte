<script lang="ts">
  import { page } from '$app/state';
  import { goto } from '$app/navigation';

  $effect(() => {
    if (page.params.id) {
      goto(`/a/${page.params.id}`, { replaceState: true });
    }
  });
</script>

<div class="py-24 text-center text-sm text-neutral-400">Перенаправление...</div>