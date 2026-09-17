<template>
    <view class="background">
        <!-- 引用封装的顶部导航组件 -->
        <top-bar :selected="0" />
        <view class="brand-title"><text class="brand-en">ECNU</text><text class="brand-cn">选课猫</text></view>
        <image :src="Logo" class="logo" mode="widthFix" />
        <view class="search-table">
            <image
                src="../../images/search_table.png"
                class="search-button"
                @click="goToSearch"
            />
        </view>
        <ToolBox class="toolbox" />
        <!-- <DebugPanel class="debug-panel" /> -->
    </view>
</template>

<script setup lang="ts">
import ToolBox from "@/pages/home/ToolBox.vue";
import Logo from "@/images/logo.png";
import DebugPanel from "@/components/DebugPanel.vue";
import TopBar from "@/components/top-bar/top-bar.vue";
import { onShow, onPageScroll } from "@dcloudio/uni-app";

onShow(() => {
    uni.hideTabBar();
});

onPageScroll((e) => {
    uni.$emit('pageScroll', e);
});

// 跳转逻辑
const goToSearch = () => {
    uni.navigateTo({
        url: "/pages/find/index/index"
    });
};

</script>

<style scoped lang="scss">
.background {
    width: 100vw;
    height: 100vh;
    position: relative;

    .logo {
        position: fixed;
        top: 43vw;
        width: 100vw;
        height: auto;
    }

    .brand-title {
        position: fixed;
        top: 33.5vw;
        display: flex;
        align-items: baseline;
        justify-content: center;
        width: 100vw;
        color: #111111;
        font-family: "Yuanti SC", "STYuanti-SC-Regular", "PingFang SC", "Microsoft YaHei", sans-serif;
        font-weight: 400;
        line-height: 1.25;
        text-align: center;

        .brand-en {
            margin-right: 0.4vw;
            font-size: 7vw;
            letter-spacing: 0.8vw;
        }

        .brand-cn {
            font-size: 7vw;
            letter-spacing: 1vw;
        }
    }

    .search-button {
        position: fixed;
        top: 105vw;
        left: 5vw;
        width: 92vw;
        height: 20vw;
    }

    .toolbox {
        margin-top: 125vw;
        position: fixed;
    }

    .mewochat {
        margin-top: 150vw;
    }

}
</style>
