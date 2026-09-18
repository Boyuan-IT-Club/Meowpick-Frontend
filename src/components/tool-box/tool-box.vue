<template>
  <view>hello</view>
</template>

<script setup lang="ts">
import { navigateToPage } from "@/utils/navigation";

const goToSearch = () => {
  navigateToPage({
    url: "/pages/find/index/index"
  });
};
</script>

<style scoped lang="scss"></style>
