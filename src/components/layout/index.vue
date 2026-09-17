<script setup lang="ts">
import Scroll from "@/components/scroll/index.vue";

let bottomHeight = computed(() =>
  [
    "",
    "/pages/index/index/index",
    "/pages/group/index/index",
    "/pages/find/index/index",
    "/pages/message/index/index",
    "/pages/user/index/index"
  ].includes(useRouteStore().url.trim())
);
const props = defineProps({
  color: { type: String, default: "#fff" }
});
const emit = defineEmits<{
  (event: "onBottom"): void;
}>();

function bottom() {
  emit("onBottom");
}
</script>
<template>
  <div
    class="root"
    :style="{
      background: `${color}`,
      height: `calc(100vh - env(safe-area-inset-bottom) - ${
        bottomHeight ? 50 : 0
      }px)`,
      maxHeight: `calc(100vh - env(safe-area-inset-bottom) - ${
        bottomHeight ? 50 : 0
      }px)`
    }"
  >
    <Scroll @bottom="bottom">
      <slot />
    </Scroll>
  </div>
</template>
<style scoped lang="scss" src="./style.scss" />
