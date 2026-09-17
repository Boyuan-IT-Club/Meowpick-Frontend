<template>
  <view class="proposal-entry">
    <text class="proposal-hint">没有找到想要的课程？</text>
    <view
      class="proposal-action"
      hover-class="proposal-action-active"
      @click="goToPropose"
    >
      <text class="proposal-plus">+</text>
      <text class="proposal-label">新增课程</text>
    </view>
  </view>
</template>

<script setup lang="ts">
const goToPropose = () => {
  uni.navigateTo({
    url: "/pages/proposal/propose"
  });
};
</script>

<style scoped lang="scss">
.proposal-entry {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20rpx;
  margin: 30rpx auto 8rpx;
  padding: 16rpx 24rpx;
}

.proposal-hint {
  color: #8a8a8a;
  font-size: 26rpx;
  line-height: 1.4;
}

.proposal-action {
  box-sizing: border-box;
  min-width: 196rpx;
  min-height: 88rpx;
  padding: 0 30rpx;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10rpx;
  color: #8f1735;
  background-color: #fff9fa;
  border: 2rpx solid #ead4da;
  border-radius: var(--app-component-radius, 5vw);
  box-shadow: 0 6rpx 16rpx rgba(75, 28, 40, 0.08);
}

.proposal-action-active {
  background-color: #f8ecef;
  transform: scale(0.98);
}

.proposal-plus {
  font-size: 36rpx;
  font-weight: 400;
  line-height: 1;
}

.proposal-label {
  font-size: 28rpx;
  font-weight: 500;
  line-height: 1;
}
</style>
