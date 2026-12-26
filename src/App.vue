<script setup lang="ts">
import { Init, resumeSession } from "@/utils/init";

onLaunch(() => {
  Init()
});
onShow(resumeSession);
onHide(() => {});
</script>
<style lang="scss">
@import "nutui-uniapp/styles/index";

page {
  width: 100%;
  height: 100%;
  /* 首页卡片圆角基准；后续用户自定义只需覆盖此变量。 */
  --app-component-radius: 5vw;
}

view {
  box-sizing: border-box;
}

input {
  box-sizing: border-box;
}
</style>
