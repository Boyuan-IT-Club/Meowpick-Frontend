<template>
  <top-bar :selected="1" />
  <view class="my-toolbar">
      <!-- 紧凑用户信息卡片 -->
      <view class="profile-card">
        <view class="profile-info">
          <view class="profile-avatar">
            <text class="avatar-placeholder">🐱</text>
          </view>
          <view class="profile-detail">
            <text class="profile-name">{{ userInfo.username || '加载中...' }}</text>
            <view class="profile-contribution">
              <text class="contribution-label">贡献值</text>
              <text class="contribution-value">{{ userInfo.contribution || 0 }}</text>
              <text class="quota-label">今日可发布次数：</text>
              <text class="quota-value">{{ availableDailyQuota }}</text>
            </view>
          </view>
        </view>
        <view
          class="edit-nickname-btn"
          :class="{ disabled: !userInfo.canEditUsername }"
          @click="goToEditNickname"
        >
          <text class="edit-icon">✎</text>
        </view>
      </view>

      <view class="tab-bar">
        <view class="tab-container">
          <view
            class="tab-item"
            :class="{ active: activeTab === 'comment' }"
            @click="switchTab('comment')"
          >
            <image
              class="tab-icon"
              :src="activeTab === 'comment' ? commentWhiteIcon : commentBlackIcon"
            />
          </view>
          <view
            class="tab-item"
            :class="{ active: activeTab === 'proposal' }"
            @click="switchTab('proposal')"
          >
            <image
              class="tab-icon"
              :src="activeTab === 'proposal' ? proposalWhiteIcon : proposalBlackIcon"
            />
          </view>
          <view class="tab-indicator-wrapper">
            <view class="tab-indicator" :class="{ 'right': activeTab === 'proposal' }" />
          </view>
        </view>
      </view>
  </view>

  <scroll-view
    scroll-y
    class="content"
    :lower-threshold="80"
    @scroll="handleListScroll"
    @scrolltolower="handleBottom"
  >
    <view class="content-top-spacer" />
    <view class="history-list">
        <template v-if="activeTab === 'comment'">
          <view v-for="item of commentList" :key="item.id" class="item">
            <MyCommentBox :data="item" @like="likeComment" />
          </view>
          <view v-if="commentList.length === 0 && !commentLoading" class="empty-state">
            <text class="empty-text">暂无吐槽记录</text>
          </view>
        </template>
        <template v-else>
          <view v-for="(item, index) of proposalList" :key="item.id" class="proposal-item" @click="goToProposalDetail(item)">
            <view class="proposal-card">
              <view class="proposal-header">
                <text class="proposal-title" :class="{ 'changed-field': isCourseFieldChanged(item, 'name') }">{{ displayCourse(item).name || item.title || '未知课程' }}</text>
                <view class="status-tag" :class="getProposalDisplayStatus(item)">{{ getProposalStatusText(item) }}</view>
              </view>

              <!-- 提案时间 -->
              <view class="review-time" v-if="item.status || item.deleted">
                <text class="review-time-label">{{ getProposalTimeLabel(item) }}：</text>
                <text class="review-time-value">{{ formatTime(getProposalTime(item)) }}</text>
              </view>

              <!-- 拒绝原因 -->
              <view class="reject-reason" v-if="item.status === 'rejected' && item.rejectReason">
                <text class="reject-label">拒绝原因：</text>
                <text class="reject-text">{{ item.rejectReason }}</text>
              </view>

              <view class="proposal-info" v-if="displayCourse(item)">
                <view class="course-detail" :class="{ 'changed-field': isCourseFieldChanged(item, 'campuses') }" v-if="displayCourse(item).campuses?.length">
                  <span class="detail-item">校区：{{ displayCourse(item).campuses.join('、') }}</span>
                </view>
                <view class="course-detail" :class="{ 'changed-field': isCourseFieldChanged(item, 'department') }" v-if="displayCourse(item).department">
                  <span class="detail-item">院系：{{ displayCourse(item).department }}</span>
                </view>
                <view class="course-detail" :class="{ 'changed-field': isCourseFieldChanged(item, 'category') }" v-if="displayCourse(item).category">
                  <span class="detail-item">分类：{{ displayCourse(item).category }}</span>
                </view>
                <view class="course-detail" :class="{ 'changed-field': isCourseFieldChanged(item, 'teachers') }" v-if="displayCourse(item).teachers?.length">
                  <span class="detail-item">教师：{{ teachersText(displayCourse(item).teachers) }}</span>
                </view>
              </view>

              <view class="proposal-footer">
                <view class="footer-spacer" />
                <view class="delete-area" @click.stop="handleDelete(index)" v-if="item.status === 'pending' && !item.deleted">
                  <text class="delete-text">删除</text>
                </view>
                <view class="edit-area" @click.stop="handleReEdit(item)" v-if="item.status === 'rejected'">
                  <text class="edit-area-text">重新编辑</text>
                </view>
              </view>
            </view>
          </view>
          <view v-if="proposalList.length === 0 && !proposalLoading" class="empty-state">
            <text class="empty-text">暂无提案记录</text>
          </view>
        </template>
        <view v-if="loading" class="loading-more">
          <text class="loading-text">加载中...</text>
        </view>
    </view>
    <view class="content-bottom-spacer" />
  </scroll-view>
</template>

<script setup lang="ts">
import { computed, ref, shallowRef } from "vue";
import { onShow, onPageScroll } from "@dcloudio/uni-app";
import { http } from "@/config";
import type { DtoCommentVO, DtoProposalVO } from "@/api/data-contracts";
import MyCommentBox from "@/pages/my-comments/MyCommentBox.vue";
import commentWhiteIcon from "@/images/comment_white.png";
import commentBlackIcon from "@/images/comment_black.png";
import proposalWhiteIcon from "@/images/add_white.png";
import proposalBlackIcon from "@/images/add_black.png";

const activeTab = ref<'comment' | 'proposal'>('comment');
const commentList = ref<DtoCommentVO[]>([]);
const proposalList = ref<DtoProposalVO[]>([]);
const COMMENT_FIRST_PAGE = 1;
const commentPage = shallowRef(COMMENT_FIRST_PAGE);
const proposalPage = ref(1);
const commentHasMore = ref(true);
const proposalHasMore = ref(true);
const commentLoading = ref(false);
const proposalLoading = ref(false);
const loading = ref(false);
const commentPageSize = 5;
const proposalPageSize = 5;
const userInfo = ref({
  username: '加载中...',
  contribution: 0,
  avatar: '',
  dailyQuota: 0,
  dailyQuotaLimit: 0,
  canEditUsername: true
});

const availableDailyQuota = computed(() => Math.max(
  userInfo.value.dailyQuotaLimit - userInfo.value.dailyQuota,
  0
));

async function fetchUserProfile() {
  try {
    const res = await http.UserController.userProfileList();
    if (res.data?.code !== 0) {
      uni.showToast({ title: res.data?.msg || '用户信息异常', icon: 'none' });
      return;
    }

    const profile = res.data.data || res.data;
    userInfo.value = {
      username: String(profile?.username || '').trim() || '默认用户',
      contribution: profile?.contribution ?? 0,
      avatar: profile?.avatar || '',
      dailyQuota: profile?.dailyQuota ?? profile?.daily_quota ?? 0,
      dailyQuotaLimit: profile?.dailyQuotaLimit ?? profile?.daily_quota_limit ?? 0,
      canEditUsername: profile?.canEditUsername ?? profile?.can_edit_username ?? true
    };
  } catch (err) {
    console.error('[API] 获取用户资料失败:', err);
    uni.showToast({ title: '获取用户信息失败', icon: 'none' });
  }
}

function goToEditNickname() {
  if (!userInfo.value.canEditUsername) {
    uni.showToast({ title: '昵称30天内仅可修改一次', icon: 'none' });
    return;
  }

  uni.showModal({
    title: '编辑昵称',
    content: '请输入不超过20个字符的昵称',
    editable: true,
    placeholderText: userInfo.value.username,
    success: async (result: any) => {
      if (!result.confirm) return;
      const username = String(result.content || '').trim();
      if (!username) {
        uni.showToast({ title: '请输入昵称', icon: 'none' });
        return;
      }
      if (username.length > 20) {
        uni.showToast({ title: '昵称不能超过20个字符', icon: 'none' });
        return;
      }

      try {
        const res = await http.UserController.userProfileUpdateCreate({ username });
        if (res.data?.code === 0) {
          const profile = res.data.data || res.data;
          userInfo.value.username = profile?.username || username;
          userInfo.value.canEditUsername = false;
          uni.showToast({ title: '昵称已更新', icon: 'success' });
        } else {
          uni.showToast({ title: res.data?.msg || '昵称更新失败', icon: 'none' });
        }
      } catch (err) {
        console.error('[API] 更新昵称失败:', err);
        uni.showToast({ title: '昵称更新失败', icon: 'none' });
      }
    }
  } as any);
}

function formatTime(dateStr?: string | Date): string {
  if (!dateStr) return '--';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '--';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day} ${h}:${min}`;
}

function getStatusText(status?: string): string {
  const statusMap: Record<string, string> = {
    'pending': '待审核',
    'approved': '已通过',
    'rejected': '已拒绝'
  };
  return statusMap[status || ''] || status || '';
}

function getProposalDisplayStatus(item: DtoProposalVO): string {
  return item.deleted ? 'deleted' : item.status || '';
}

function getProposalStatusText(item: DtoProposalVO): string {
  return item.deleted ? '已删除' : getStatusText(item.status);
}

function getProposalTimeLabel(item: DtoProposalVO): string {
  if (item.deleted) return '删除时间';
  const labelMap: Record<string, string> = {
    'pending': '发布时间',
    'approved': '通过时间',
    'rejected': '拒绝时间'
  };
  return labelMap[item.status || ''] || '时间';
}

function getProposalTime(item: DtoProposalVO): string | undefined {
  if (item.deleted) {
    return (item as any).deletedAt || item.updatedAt || item.createdAt;
  }
  return item.status === 'pending' ? item.createdAt : item.updatedAt;
}

function displayCourse(item: DtoProposalVO): any {
  return (item as any).finalCourse || item.course || {};
}

function teachersText(teachers: any[] = []): string {
  return teachers
    .map((teacher: any) => typeof teacher === 'string' ? teacher : `${teacher.name || ''}${teacher.title || ''}`)
    .filter(Boolean)
    .join('、');
}

function isCourseFieldChanged(item: DtoProposalVO, field: 'name' | 'campuses' | 'department' | 'category' | 'teachers'): boolean {
  const finalCourse = (item as any).finalCourse;
  if (!finalCourse) return false;
  const stringify = (value: any) => {
    if (field === 'teachers') {
      return Array.isArray(value)
        ? value.map((teacher: any) => typeof teacher === 'string' ? teacher : `${teacher.name || ''}${teacher.title || ''}`).join('、')
        : '';
    }
    return Array.isArray(value) ? value.join('、') : value || '';
  };
  return stringify(item.course?.[field]) !== stringify(finalCourse[field]);
}

function handleReEdit(item: DtoProposalVO) {
  uni.navigateTo({
    url: `/pages/proposal/propose?editProposalId=${item.id}`
  });
}

onShow(() => {
  uni.hideTabBar();
  fetchUserProfile();
  if (activeTab.value === 'comment') {
    fetchComments(COMMENT_FIRST_PAGE);
  } else if (activeTab.value === 'proposal') {
    fetchProposals(1, true);
  }
});

const switchTab = (tab: 'comment' | 'proposal') => {
  activeTab.value = tab;
  if (tab === 'comment') {
    fetchComments(COMMENT_FIRST_PAGE);
  } else {
    fetchProposals(1, true);
  }
};

function fetchComments(page: number) {
  if (commentLoading.value || (!commentHasMore.value && page > COMMENT_FIRST_PAGE)) return;
  commentLoading.value = true;
  loading.value = true;

  if (page === COMMENT_FIRST_PAGE) {
    commentList.value = [];
    commentHasMore.value = true;
  }

  http.CommentController.commentHistoryCreate({ page, pageSize: commentPageSize }).then((res) => {
    if (res.data?.code === 0) {
      const responseData = res.data.data || res.data;
      const comments = responseData?.comments || [];
      comments.forEach((comment) => {
        commentList.value.push(comment);
      });
      const total = responseData?.total;
      commentHasMore.value = typeof total === 'number' && total >= commentList.value.length
        ? commentList.value.length < total
        : comments.length === commentPageSize;
      commentPage.value = page;
    }
  }).catch((err) => {
    console.error('[API] 获取评论历史失败:', err);
  }).finally(() => {
    commentLoading.value = false;
    loading.value = false;
  });
}

function fetchProposals(page: number, forceRefresh = false) {
  if (proposalLoading.value || (!forceRefresh && !proposalHasMore.value && page > 1)) return;
  proposalLoading.value = true;
  loading.value = true;

  if (page === 1) {
    proposalList.value = [];
    proposalHasMore.value = true;
  }

  http.ProposalController.proposalHistoryList({ page, pageSize: proposalPageSize }).then((res) => {
    if (res.data?.code === 0) {
      const responseData = res.data.data || res.data;
      const proposals = responseData?.proposals || [];
      proposals.forEach((proposal) => {
        proposalList.value.push({
          ...proposal,
          finalCourse: proposal.finalCourse || (proposal as any).final_course
        });
      });
      const total = responseData?.total;
      proposalHasMore.value = typeof total === 'number' && total >= proposalList.value.length
        ? proposalList.value.length < total
        : proposals.length === proposalPageSize;
      proposalPage.value = page;
    }
  }).catch((err) => {
    console.error('[API] 获取提案历史失败:', err);
  }).finally(() => {
    proposalLoading.value = false;
    loading.value = false;
  });
}

function likeComment(target: string) {
  const comment = commentList.value.find(c => c.id === target);
  if (!comment) return;

  http.LikeController.likeCreate(target, {
    targetId: target,
    targetType: 'comment'
  }).then((res) => {
    if (res.data?.code === 0) {
      const isLiked = res.data?.like ?? res.data?.data?.like ?? !comment.like;
      const newCnt = res.data?.likeCnt ?? res.data?.data?.likeCnt ?? (isLiked ? comment.likeCnt! + 1 : comment.likeCnt! - 1);
      comment.like = isLiked;
      comment.likeCnt = newCnt;
    }
  }).catch((err) => {
    console.error('[API] 点赞评论失败:', err);
  });
}

function handleDelete(index: number) {
  const proposal = proposalList.value[index];
  if (!proposal?.id) return;

  uni.showModal({
    title: '确认删除',
    content: '确定要删除该提案吗？删除后不可恢复。',
    success: (res) => {
      if (res.confirm) {
        http.ProposalController.proposalDeleteCreate(proposal.id!, {
          proposalId: proposal.id
        }).then((res) => {
          if (res.data?.code === 0) {
            uni.showToast({ title: '已删除', icon: 'success' });
            proposalList.value.splice(index, 1);
          } else {
            uni.showToast({ title: res.data?.msg || '删除失败', icon: 'none' });
          }
        }).catch((err) => {
          console.error('[API] 删除提案失败:', err);
          uni.showToast({ title: '删除失败', icon: 'none' });
        });
      }
    }
  });
}

function goToProposalDetail(item: DtoProposalVO) {
  uni.navigateTo({
    url: `/pages/proposal/detail?id=${item.id}&data=${encodeURIComponent(JSON.stringify(item))}`
  });
}

function handleBottom() {
  if (activeTab.value === 'comment') {
    if (commentHasMore.value && !commentLoading.value) {
      fetchComments(commentPage.value + 1);
    }
  } else {
    if (proposalHasMore.value && !proposalLoading.value) {
      fetchProposals(proposalPage.value + 1);
    }
  }
}

function handleListScroll(e: any) {
  uni.$emit('pageScroll', { scrollTop: e.detail?.scrollTop || 0 });
}

onPageScroll((e) => {
  uni.$emit('pageScroll', e);
});
</script>

<style scoped lang="scss">
:global(page) {
  background-color: #f8f8f8;
}

.content {
  position: fixed;
  top: calc(20vw + 44px);
  left: 0;
  right: 0;
  bottom: 0;
  padding: 0;
  width: 100%;
  box-sizing: border-box;
  overflow-y: auto;
  z-index: 1;
}

.content-top-spacer {
  height: 18vw;
}

.history-list {
  padding: 0 5vw;
}

.content-bottom-spacer {
  height: calc(26vw + env(safe-area-inset-bottom));
}

.profile-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex: 1;
  min-width: 0;
  height: 13vw;
  background: #ffffff;
  border: 0.4vw solid #b70030;
  border-radius: 7vw;
  box-shadow: 0 10rpx 28rpx rgba(0, 0, 0, 0.18);
  padding: 1.2vw 2vw;

  .profile-info {
    display: flex;
    align-items: center;

    .profile-avatar {
      width: 8.5vw;
      height: 8.5vw;
      border-radius: 50%;
      background: linear-gradient(135deg, #ffb3c6, #ff8fab);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      .avatar-placeholder {
        font-size: 4.5vw;
      }
    }

    .profile-detail {
      min-width: 0;
      margin-left: 2vw;
      display: flex;
      flex-direction: column;

      .profile-name {
        display: block;
        max-width: 28vw;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
        font-size: 3.2vw;
        font-weight: bold;
        color: #333;
      }

      .profile-contribution {
        display: flex;
        align-items: center;
        margin-top: 0.3vw;

        .contribution-label {
          font-size: 2.5vw;
          color: #999;

          &::after {
            content: "：";
          }
        }

        .contribution-value {
          font-size: 2.8vw;
          font-weight: 600;
          color: #b70030;
        }

        .quota-label {
          margin-left: 1.5vw;
          font-size: 2.5vw;
          color: #999;
        }

        .quota-value {
          font-size: 2.8vw;
          font-weight: 600;
          color: #b70030;
        }
      }
    }
  }

  .edit-nickname-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 7vw;
    height: 7vw;
    margin-left: 1vw;
    background: #fff0f6;
    border-radius: 50%;
    border: 1px solid #ffadd2;

    .edit-icon {
      font-size: 3.8vw;
      color: #b70030;
    }

    &.disabled {
      opacity: 0.5;
    }
  }
}

.my-toolbar {
  position: fixed;
  top: calc(20vw + 44px + 3vw);
  left: 5vw;
  right: 5vw;
  z-index: 100;
  display: flex;
  align-items: center;
  gap: 2vw;
  height: 13vw;
  background: transparent;
  pointer-events: none;

  .profile-card,
  .tab-bar {
    pointer-events: auto;
  }
}

.tab-bar {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 25vw;
  height: 13vw;
  flex-shrink: 0;
  background: transparent;
}

.tab-container {
  display: flex;
  position: relative;
  width: 100%;
  height: 100%;
  background-color: #f5f5f5;
  border-radius: 7vw;
  padding: 1vw;
  box-shadow: 0 10rpx 28rpx rgba(0, 0, 0, 0.18);
}

.tab-item {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
  padding: 0;
  z-index: 2;
  cursor: pointer;
  position: relative;

  .tab-icon {
    width: 4.8vw;
    height: 4.8vw;
  }
}

.tab-indicator-wrapper {
  position: absolute;
  top: 1vw;
  left: 1vw;
  width: calc(50% - 1vw);
  height: calc(100% - 2vw);
  z-index: 1;

  .tab-indicator {
    width: 100%;
    height: 100%;
    background-color: #b70030;
    border-radius: 7vw;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);

    &.right {
      transform: translateX(100%);
    }
  }
}

.proposal-item {
  margin-bottom: 3vw;
}

.proposal-card {
  background-color: #ffffff;
  width: 87vw;
  border-radius: 3vw;
  box-shadow: 1px 1px 5px 0px #0000001f;
  padding: 4vw;
  margin-top: 3vw;

  .proposal-header {
    display: flex;
    flex-direction: row;
    align-items: center;

    .proposal-title {
      flex: 1;
      font-size: 4vw;
      font-weight: bold;
      color: #333;

      &.changed-field {
        color: #b70030;
      }
    }

    .status-tag {
      font-size: 2.8vw;
      padding: 0.5vw 2vw;
      border-radius: 2vw;
      margin-left: 2vw;

      &.pending {
        background-color: #fff7e6;
        color: #fa8c16;
      }

      &.approved {
        background-color: #f6ffed;
        color: #52c41a;
      }

      &.rejected {
        background-color: #fff1f0;
        color: #ff4d4f;
      }

      &.deleted {
        background-color: #f5f5f5;
        color: #8c8c8c;
      }
    }
  }

  .proposal-info {
    margin-top: 3vw;

    .info-section-title {
      font-size: 3vw;
      font-weight: 600;
      color: #b70030;
      margin-bottom: 2vw;
      padding-bottom: 1vw;
      border-bottom: 1px dashed #ffd6e7;
    }

    .course-detail {
      display: flex;
      flex-wrap: wrap;
      gap: 2vw;
      margin-bottom: 2vw;

      .detail-item {
        font-size: 3vw;
        color: #666666;
        background-color: #f5f5f5;
        padding: 0.5vw 2vw;
        border-radius: 2vw;
      }
    }

    .course-detail.changed-field .detail-item {
      background-color: #fff1f0;
      border: 1px solid #ffccc7;
      color: #b70030;
    }
  }

  .review-time {
    margin-top: 2vw;
    display: flex;
    align-items: center;

    .review-time-label {
      font-size: 3vw;
      color: #999;
    }

    .review-time-value {
      font-size: 3vw;
      color: #666;
      margin-left: 1vw;
    }
  }

  .reject-reason {
    margin-top: 2vw;
    background: #fff1f0;
    border-radius: 2vw;
    padding: 2vw 3vw;

    .reject-label {
      font-size: 3vw;
      color: #ff4d4f;
      font-weight: 600;
    }

    .reject-text {
      font-size: 3vw;
      color: #cf1322;
      margin-left: 1vw;
    }
  }

  .proposal-footer {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    margin-top: 3vw;
    padding-top: 3vw;
    border-top: 1px solid #f0f0f0;

    .delete-area {
      padding: 1.5vw 3vw;
      border-radius: 2vw;
      background-color: #fff1f0;

      .delete-text {
        font-size: 3.2vw;
        color: #ff4d4f;
      }
    }

    .edit-area {
      padding: 1.5vw 3vw;
      border-radius: 2vw;
      background-color: #f6ffed;

      .edit-area-text {
        font-size: 3.2vw;
        color: #52c41a;
      }
    }

    .footer-spacer {
      flex: 1;
    }
  }
}

.empty-state {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20vw 0;

  .empty-text {
    font-size: 4vw;
    color: #999;
  }
}

.loading-more {
  display: flex;
  justify-content: center;
  padding: 4vw 0;

  .loading-text {
    font-size: 3.5vw;
    color: #999;
  }
}

</style>
