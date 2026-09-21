<template>
  <top-bar :selected="2" />

  <div class="search-bar">
    <div class="search-input">
      <image src="@/images/search-icon.png" class="search-icon" />
      <input 
        type="text" 
        placeholder="搜索提案名称"
        v-model="searchKeyword"
        @input="handleSearchDebounce"
        @confirm="handleSearchConfirm"
      />
      <view v-if="searchKeyword" class="clear-btn" @click="clearSearch">
        <text class="clear-text">✕</text>
      </view>
    </div>
    <button class="filter-btn" :class="{ active: isFilterMode && isFiltered }" @click="showFilterModal = true">
      <text class="filter-icon">筛选</text>
    </button>
  </div>

  <scroll-view
    scroll-y
    class="content"
    :lower-threshold="80"
    @scroll="handleContentScroll"
    @scrolltolower="handleLoadMore"
  >
    <view class="content-top-spacer" />

    <div class="loading-state" v-if="loading && !listReady && proposals.length === 0">
      <div class="loading-spinner"></div>
      <text class="loading-text">加载中...</text>
    </div>

    <div class="proposal-list" v-if="proposals.length > 0">
      <div
        v-for="(item, index) in proposals"
        :key="item.id"
        class="proposal-item"
        :class="{ 'status-approved': item.status === 'approved', 'status-rejected': item.status === 'rejected' }"
        @click="goToDetail(item)"
      >
        <div class="proposal-info">
          <h3 class="course-name" :class="{ 'changed-field': isAdmin && item.changedFields?.name }">{{ item.courseName }}</h3>
          <div class="course-detail" :class="{ 'changed-field': isAdmin && item.changedFields?.campus }">
            <span class="detail-item">校区：{{ item.campus }}</span>
          </div>
          <div class="course-detail" :class="{ 'changed-field': isAdmin && item.changedFields?.department }">
            <span class="detail-item">院系：{{ item.department }}</span>
          </div>
          <div class="course-detail" :class="{ 'changed-field': isAdmin && item.changedFields?.category }">
            <span class="detail-item">分类：{{ item.category }}</span>
          </div>
          <div class="course-detail" :class="{ 'changed-field': isAdmin && item.changedFields?.teachers }">
            <span class="detail-item">教师：{{ item.teachers || '暂无' }}</span>
          </div>
          <div class="status-tags" v-if="item.status">
            <span class="status-tag" :class="item.status">{{ getStatusText(item.status) }}</span>
          </div>
        </div>
        <div v-if="isAdmin" class="admin-action" @click.stop>
          <div class="admin-btns">
            <template v-if="item.status === 'pending'">
              <button
                class="admin-btn approve"
                @click="handleApprove(index)"
              >
                通过
              </button>
              <button
                class="admin-btn reject"
                @click="handleReject(index)"
              >
                拒绝
              </button>
            </template>
            <button
              v-else
              class="admin-btn withdraw"
              @click="handleWithdraw(index)"
            >
              撤回
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="loading && proposals.length > 0" class="loading-more">
      <text class="loading-more-text">加载中...</text>
    </div>

    <div class="empty-state" v-if="listReady && !loading && proposals.length === 0">
      <text>暂无提案，快来发起第一个吧～</text>
      <button class="empty-btn" @click="goToPropose">发起提案</button>
    </div>

    <div v-if="noMore && proposals.length > 0 && !loading" class="no-more">
      <text class="no-more-text">没有更多了</text>
    </div>

    <view class="content-bottom-spacer" />
  </scroll-view>

  <div class="fab-group">
    <button v-if="isAdmin" class="log-btn" @click="goToLog">
      <span class="log-icon">📋</span>
    </button>
    <button class="add-btn" @click="goToPropose">
      <span class="plus">+</span>
    </button>
  </div>

  <div class="modal-mask" v-if="showFilterModal" @click="showFilterModal = false">
    <div class="modal-content" @click.stop :class="{ 'modal-content-enter': showFilterModal }">
      <div class="modal-header">
        <div class="modal-title">筛选条件</div>
        <div class="close-btn" @click="showFilterModal = false">×</div>
      </div>
      <div class="filter-content">
        <div class="filter-section">
          <div class="filter-label">提案状态 <span v-if="isAdmin" class="required-mark">(多选)</span></div>
          <div class="tags-group">
            <div
              class="tag-item" 
              v-for="status in visibleStatusOptions"
              :key="status.value"
              :class="{ active: filterForm.status.includes(status.value) }"
              @click="isAdmin && toggleStatus(status.value)"
            >
              {{ status.label }}
            </div>
          </div>
          <div class="divider"></div>
        </div>

        <div class="filter-section">
          <div class="filter-label">校区 <span class="required-mark">(多选)</span></div>
          <div class="tags-group">
            <div 
              class="tag-item" 
              v-for="campus in campusOptions" 
              :key="campus"
              :class="{ active: filterForm.campus.includes(campus) }"
              @click="toggleCampus(campus)"
            >
              {{ campus }}
            </div>
          </div>
          <div class="divider"></div>
        </div>

        <div class="filter-section">
          <div class="filter-label">开课院系</div>
          <div class="form-row" @click="openSearchModal('department')">
            <div class="input-display">{{ filterForm.department || '请输入开课院系' }}</div>
            <text class="arrow">›</text>
          </div>
          <div class="divider"></div>
        </div>

        <div class="filter-section">
          <div class="filter-label">课程分类</div>
          <div class="form-row" @click="openSearchModal('category')">
            <div class="input-display">{{ filterForm.category || '请输入课程分类' }}</div>
            <text class="arrow">›</text>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="reset-btn" @click="resetFilter">重置</button>
        <button class="confirm-btn" @click="applyFilter">确定</button>
      </div>
    </div>
  </div>

  <SearchModal
    v-model:visible="showSearchModal"
    :title="modalTitle"
    :placeholder="searchPlaceholder"
    :field="currentField"
    :initial-value="currentFilterSearchValue"
    @select="handleSearchSelect"
  />

  <RejectModal
    v-model:visible="showRejectModal"
    @confirm="handleRejectConfirm"
  />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onHide, onLoad, onShow, onPageScroll } from '@dcloudio/uni-app';
import { http } from '@/config';
import { campusesData } from '@/data/mappingData';
import SearchModal from '@/components/proposal-components/SearchModal.vue';
import RejectModal from '@/components/proposal-components/RejectModal.vue';
import { formatTeacherNames } from '@/utils/teacher';
import { navigateToPage } from '@/utils/navigation';
import { getProposalErrorMessage } from '@/utils/proposalError';

interface Proposal {
  id: string;
  courseName: string;
  campus: string;
  department: string;
  teachers: string;
  category: string;
  creatorId: string;
  finalCourseId?: string;
  status?: 'pending' | 'approved' | 'rejected';
  changedFields?: Record<'name' | 'campus' | 'department' | 'category' | 'teachers', boolean>;
}

const isAdmin = ref(false);
const proposals = ref<Proposal[]>([]);
const loading = ref(false);
const listReady = ref(false);
const searchKeyword = ref('');
const showFilterModal = ref(false);
const showSearchModal = ref(false);
const showRejectModal = ref(false);
const rejectTargetId = ref('');
const currentField = ref('');
const FIRST_PAGE = 1;
const currentPage = ref(FIRST_PAGE);
const pageSize = 10;
const noMore = ref(false);
const isFilterMode = ref(false);
let searchTimer: ReturnType<typeof setTimeout> | null = null;
let showRefreshRunning = false;

const statusOptions = [
  { label: '待审核', value: 'pending' },
  { label: '已通过', value: 'approved' },
  { label: '已拒绝', value: 'rejected' }
];

const visibleStatusOptions = computed(() => isAdmin.value
  ? statusOptions
  : statusOptions.filter(status => status.value === 'approved'));

const campusOptions = campusesData;

const filterForm = ref({
  status: statusOptions.map(s => s.value),
  campus: [...campusOptions] as string[],
  department: '',
  category: ''
});

const modalTitle = computed(() => {
  const titles: Record<string, string> = {
    department: '开课院系',
    category: '课程分类'
  };
  return titles[currentField.value] || '搜索';
});

const searchPlaceholder = computed(() => {
  const placeholders: Record<string, string> = {
    department: '请输入开课院系进行搜索',
    category: '请输入课程分类进行搜索'
  };
  return placeholders[currentField.value] || '请输入关键词';
});

const currentFilterSearchValue = computed(() => {
  if (currentField.value === 'department') return filterForm.value.department;
  if (currentField.value === 'category') return filterForm.value.category;
  return '';
});

const isFiltered = computed(() => {
  const defaultStatuses = isAdmin.value ? statusOptions.map(item => item.value) : ['approved'];
  const hasSameItems = (left: string[], right: string[]) => (
    left.length === right.length && left.every(item => right.includes(item))
  );
  return !hasSameItems(filterForm.value.status, defaultStatuses) ||
         !hasSameItems(filterForm.value.campus, campusOptions) ||
         Boolean(filterForm.value.department) ||
         Boolean(filterForm.value.category);
});

const checkAdmin = async () => {
  try {
    const res = await http.AuthController.authIsAdminList();
    if (res.data?.code === 0) {
      const responseData = res.data.data || res.data;
      isAdmin.value = responseData?.isAdmin ?? res.data?.isAdmin ?? false;
    }
  } catch {
    isAdmin.value = false;
  }
};

const normalizeId = (value: unknown): string => {
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value);
  }
  if (value && typeof value === 'object') {
    const objectId = value as Record<string, unknown>;
    return normalizeId(objectId.$oid || objectId.oid || objectId.value);
  }
  return '';
};

const getCourseObjectId = (course: any): string => normalizeId(
  course?.id || course?._id || course?.courseId || course?.courseID || course?.course_id
);

/**
 * Approved proposals may expose their formal course in different shapes between
 * list and detail endpoints. Read the explicit relationship first, then fall
 * back to the approved course object returned by the public list.
 */
const getProposalCourseId = (proposal: any): string => {
  const finalCourse = proposal?.finalCourse || proposal?.final_course ||
    proposal?.approvedCourse || proposal?.approved_course;
  const explicitId = proposal?.finalCourseId || proposal?.finalCourseID ||
    proposal?.final_course_id || proposal?.approvedCourseId ||
    proposal?.approved_course_id || proposal?.courseId ||
    proposal?.courseID || proposal?.course_id;

  return getCourseObjectId(finalCourse) || normalizeId(explicitId) ||
    (proposal?.status === 'approved' ? getCourseObjectId(proposal?.course) : '');
};

const mapProposalItem = (item: any): Proposal => {
  const originalCourse = item.course || {};
  const finalCourse = item.finalCourse || item.final_course;
  // 已通过提案展示审批后的正式课程；待审核和已拒绝提案展示用户原始填写内容。
  const course = item.status === 'approved' && finalCourse ? finalCourse : originalCourse;
  const courseValue = (courseData: any, field: 'name' | 'campus' | 'department' | 'category' | 'teachers') => {
    if (field === 'campus') return Array.isArray(courseData?.campuses) ? courseData.campuses.join('、') : '';
    if (field === 'teachers') {
      return formatTeacherNames(courseData?.teachers);
    }
    return courseData?.[field] || '';
  };
  // 只有管理员需要在卡片上标记审批前后的字段差异。
  const changedFields = isAdmin.value && item.status === 'approved' && finalCourse ? {
    name: courseValue(originalCourse, 'name') !== courseValue(finalCourse, 'name'),
    campus: courseValue(originalCourse, 'campus') !== courseValue(finalCourse, 'campus'),
    department: courseValue(originalCourse, 'department') !== courseValue(finalCourse, 'department'),
    category: courseValue(originalCourse, 'category') !== courseValue(finalCourse, 'category'),
    teachers: courseValue(originalCourse, 'teachers') !== courseValue(finalCourse, 'teachers')
  } : undefined;
  return {
    id: item.id || '',
    courseName: course.name || item.title || '未知课程',
    campus: Array.isArray(course.campuses) ? course.campuses.join('、') : '',
    department: course.department || '',
    teachers: formatTeacherNames(course.teachers),
    category: course.category || '',
    creatorId: item.userId || '',
    finalCourseId: getProposalCourseId(item),
    status: item.status || 'pending',
    changedFields
  };
};

const mapVisibleProposals = (items: any[]): Proposal[] => items
  .filter(Boolean)
  .map(mapProposalItem)
  .filter(item => isAdmin.value || item.status === 'approved');

const fetchProposals = async (
  page: number = FIRST_PAGE,
  preserveExisting = false,
  requestPageSize = pageSize
) => {
  if (loading.value) return;
  loading.value = true;

  try {
    const res = await http.ProposalController.proposalListList({
      page,
      pageSize: requestPageSize
    });

    if (res.data?.code === 0) {
      const responseData = res.data.data || res.data;
      const list = responseData?.proposals || [];
      const mapped = mapVisibleProposals(list);
      if (page === FIRST_PAGE) {
        proposals.value = mapped;
      } else {
        proposals.value = [...proposals.value, ...mapped];
      }
      const total = responseData?.total;
      const hasValidTotal = typeof total === 'number' && total >= proposals.value.length;
      noMore.value = isAdmin.value && hasValidTotal
        ? proposals.value.length >= total
        : list.length < requestPageSize;
      currentPage.value = preserveExisting
        ? Math.max(FIRST_PAGE, Math.ceil(requestPageSize / pageSize))
        : page;
    } else if (res.data?.code === 108000001) {
      if (!listReady.value) {
        proposals.value = [];
        noMore.value = true;
      }
    } else {
      if (!listReady.value) {
        proposals.value = [];
        noMore.value = true;
      }
    }
  } catch (err) {
    console.error('[API] 获取提案列表失败:', err);
    if (page === FIRST_PAGE && !listReady.value) {
      proposals.value = [];
      noMore.value = true;
    }
  } finally {
    loading.value = false;
    if (page === FIRST_PAGE) listReady.value = true;
  }
};

const fetchSuggestedProposals = async (
  page: number = FIRST_PAGE,
  preserveExisting = false,
  requestPageSize = pageSize
) => {
  if (loading.value) return;
  loading.value = true;

  try {
    const query: {
      keyword?: string;
      status: string[];
      campus: string[];
      department?: string;
      category?: string;
      page: number;
      pageSize: number;
    } = {
      status: isAdmin.value ? filterForm.value.status : ['approved'],
      campus: filterForm.value.campus,
      page,
      pageSize: requestPageSize
    };
    const keyword = searchKeyword.value.trim();
    const department = filterForm.value.department.trim();
    const category = filterForm.value.category.trim();
    if (keyword) query.keyword = keyword;
    if (department) query.department = department;
    if (category) query.category = category;

    const res = await http.ProposalController.proposalSuggestList(query);

    if (res.data?.code === 0) {
      const responseData = res.data.data || res.data;
      const list = responseData?.proposals || [];
      const mapped = mapVisibleProposals(list);
      if (page === FIRST_PAGE) {
        proposals.value = mapped;
      } else {
        proposals.value = [...proposals.value, ...mapped];
      }
      const total = responseData?.total;
      const hasValidTotal = typeof total === 'number' && total >= proposals.value.length;
      noMore.value = hasValidTotal
        ? proposals.value.length >= total
        : list.length < requestPageSize;
      currentPage.value = preserveExisting
        ? Math.max(FIRST_PAGE, Math.ceil(requestPageSize / pageSize))
        : page;
    } else {
      if (!listReady.value) {
        proposals.value = [];
        noMore.value = true;
      }
    }
  } catch (err) {
    console.error('[API] 搜索或筛选提案失败:', err);
    if (page === FIRST_PAGE && !listReady.value) {
      proposals.value = [];
      noMore.value = true;
    }
  } finally {
    loading.value = false;
    if (page === FIRST_PAGE) listReady.value = true;
  }
};

const fetchDefaultProposals = (page: number = FIRST_PAGE) => {
  return isAdmin.value ? fetchProposals(page) : fetchSuggestedProposals(page);
};

const shouldUseSuggest = () => (
  !isAdmin.value || isFilterMode.value || Boolean(searchKeyword.value.trim())
);

const handleSearchDebounce = () => {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    handleSearchConfirm();
  }, 500);
};

const handleSearchConfirm = () => {
  currentPage.value = FIRST_PAGE;
  noMore.value = false;
  if (shouldUseSuggest()) {
    fetchSuggestedProposals(FIRST_PAGE);
  } else {
    fetchProposals(FIRST_PAGE);
  }
};

const clearSearch = () => {
  searchKeyword.value = '';
  currentPage.value = FIRST_PAGE;
  noMore.value = false;
  if (shouldUseSuggest()) {
    fetchSuggestedProposals(FIRST_PAGE);
  } else {
    fetchProposals(FIRST_PAGE);
  }
};

const toggleStatus = (status: string) => {
  const index = filterForm.value.status.indexOf(status);
  if (index > -1) {
    filterForm.value.status.splice(index, 1);
  } else {
    filterForm.value.status.push(status);
  }
};

const toggleCampus = (campus: string) => {
  const index = filterForm.value.campus.indexOf(campus);
  if (index > -1) {
    filterForm.value.campus.splice(index, 1);
  } else {
    filterForm.value.campus.push(campus);
  }
};

const openSearchModal = (field: string) => {
  currentField.value = field;
  showSearchModal.value = true;
};

const handleSearchSelect = (item: string) => {
  switch (currentField.value) {
    case 'department':
      filterForm.value.department = item;
      break;
    case 'category':
      filterForm.value.category = item;
      break;
  }
};

const resetFilter = () => {
  filterForm.value = {
    status: isAdmin.value ? statusOptions.map(s => s.value) : ['approved'],
    campus: [...campusOptions],
    department: '',
    category: ''
  };
};

const applyFilter = () => {
  showFilterModal.value = false;
  isFilterMode.value = true;
  currentPage.value = FIRST_PAGE;
  noMore.value = false;
  fetchSuggestedProposals(FIRST_PAGE);
};

const getStatusText = (status: string) => {
  const statusMap: Record<string, string> = {
    'pending': '待审核',
    'approved': '已通过',
    'rejected': '已拒绝'
  };
  return statusMap[status] || status;
};

const navigateFromProposalCard = (url: string) => {
  navigateToPage({ url });
};

const goToDetail = (item: Proposal) => {
  if (!isAdmin.value) {
    if (item.finalCourseId) {
      navigateFromProposalCard(`/pages/course/index/index?id=${item.finalCourseId}`);
    } else {
      uni.showToast({ title: '未找到对应课程', icon: 'none' });
    }
    return;
  }

  navigateFromProposalCard(
    `/pages/proposal/detail?id=${item.id}&data=${encodeURIComponent(JSON.stringify(item))}`
  );
};

const goToPropose = () => {
  navigateToPage({
    url: "/pages/proposal/propose"
  });
};

const goToLog = () => {
  navigateToPage({
    url: "/pages/proposal/log"
  });
};

const handleApprove = (index: number) => {
  const proposal = proposals.value[index];
  if (!proposal) return;

  navigateToPage({
    url: `/pages/proposal/propose?approveProposalId=${proposal.id}&data=${encodeURIComponent(JSON.stringify(proposal))}`
  });
};

const handleReject = (index: number) => {
  const proposal = proposals.value[index];
  if (!proposal) return;
  rejectTargetId.value = proposal.id;
  showRejectModal.value = true;
};

const handleRejectConfirm = async (reason: string) => {
  const proposalId = rejectTargetId.value;
  if (!proposalId) return;

  try {
    const res = await http.ProposalController.proposalRejectCreate(proposalId, {
      proposalId,
      reason
    });

    if (res.data?.code === 0) {
      uni.showToast({ title: '已拒绝', icon: 'success' });
      if (shouldUseSuggest()) {
        fetchSuggestedProposals(currentPage.value);
      } else {
        fetchProposals(currentPage.value);
      }
    } else {
      uni.showToast({ title: getProposalErrorMessage(res.data, 'reject'), icon: 'none' });
    }
  } catch (err) {
    console.error('[API] 拒绝提案失败:', err);
    uni.showToast({ title: getProposalErrorMessage(err, 'reject'), icon: 'none' });
  } finally {
    rejectTargetId.value = '';
  }
};

const handleWithdraw = async (index: number) => {
  const proposal = proposals.value[index];
  if (!proposal) return;

  // RevokeProposal is only for administrator approval results.
  let actionType: 'approve' | 'reject';
  if (proposal.status === 'approved') {
    actionType = 'approve';
  } else if (proposal.status === 'rejected') {
    actionType = 'reject';
  } else {
    return;
  }

  try {
    const res = await http.ProposalController.proposalRevokeCreate(proposal.id, {
      actionType
    });

    if (res.data?.code === 0) {
      uni.showToast({ title: '已撤回', icon: 'success' });
      if (shouldUseSuggest()) {
        fetchSuggestedProposals(currentPage.value);
      } else {
        fetchProposals(currentPage.value);
      }
    } else {
      uni.showToast({ title: getProposalErrorMessage(res.data, 'revoke'), icon: 'none' });
    }
  } catch (err) {
    console.error('[API] 撤回提议失败:', err);
    uni.showToast({ title: getProposalErrorMessage(err, 'revoke'), icon: 'none' });
  }
};

onLoad(() => {
  uni.hideTabBar({ animation: false });
});

onShow(async () => {
  if (showRefreshRunning) return;
  showRefreshRunning = true;
  try {
    const wasReady = listReady.value;
    const previousAdmin = isAdmin.value;
    await checkAdmin();
    if (!wasReady || previousAdmin !== isAdmin.value) {
      resetFilter();
      isFilterMode.value = false;
    }
    const refreshPageSize = Math.min(pageSize * Math.max(currentPage.value, FIRST_PAGE), 100);
    if (shouldUseSuggest()) {
      await fetchSuggestedProposals(FIRST_PAGE, true, refreshPageSize);
    } else {
      await fetchProposals(FIRST_PAGE, true, refreshPageSize);
    }
  } finally {
    showRefreshRunning = false;
  }
});

onHide(() => {
  if (searchTimer) {
    clearTimeout(searchTimer);
    searchTimer = null;
  }
});

onPageScroll((e) => {
  uni.$emit('pageScroll', e);
});

const handleContentScroll = (e: any) => {
  const target = e.target || e.detail;
  const scrollTop = target?.scrollTop || 0;
  uni.$emit('pageScroll', { scrollTop });
};

const handleLoadMore = () => {
  if (loading.value || noMore.value) return;
  const nextPage = currentPage.value + 1;
  if (shouldUseSuggest()) {
    fetchSuggestedProposals(nextPage);
  } else {
    fetchDefaultProposals(nextPage);
  }
};
</script>

<style scoped lang="scss">
.search-bar {
  position: fixed;
  top: calc(20vw + 44px + 3vw);
  left: 5vw;
  right: 5vw;
  z-index: 100;
  display: flex;
  align-items: center;
  gap: 2vw;
  height: 11vw;
  background: transparent;
  pointer-events: none;
}

.search-input {
  flex: 1;
  display: flex;
  align-items: center;
  background-color: #ffffff;
  border-radius: var(--app-component-radius, 5vw);
  height: 11vw;
  padding: 0 3vw;
  border: 0.45vw solid #b70030;
  box-shadow: 0 10rpx 28rpx rgba(0, 0, 0, 0.18);
  pointer-events: auto;
}

.search-icon {
  width: 4vw;
  height: 4vw;
  margin-right: 2vw;
  opacity: 0.6;
}

.search-input input {
  flex: 1;
  border: none;
  background: transparent;
  font-size: 3.5vw;
  color: #333;
  outline: none;
  
  &::placeholder {
    color: #999;
  }
}

.clear-btn {
  width: 5vw;
  height: 5vw;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-left: 2vw;

  .clear-text {
    font-size: 3.5vw;
    color: #999;
  }
}

.filter-btn {
  background-color: #ffffff;
  color: #b70030;
  border: 1px solid #b70030;
  border-radius: var(--app-component-radius, 5vw);
  height: 11vw;
  padding: 0 4vw;
  font-size: 3.5vw;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 10rpx 28rpx rgba(0, 0, 0, 0.18);
  transition: all 0.2s;
  flex-shrink: 0;
  pointer-events: auto;
  
  &:active {
    background-color: #F5F5F5;
    transform: scale(0.98);
  }
  
  &.active {
    background-color: #b70030;
    color: white;
    border-color: #b70030;
    box-shadow: 0 2px 8px rgba(183, 0, 48, 0.2);
    
    &:active {
      background-color: #9a0028;
    }
  }
}

.filter-icon {
  font-size: 3.5vw;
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

.content-bottom-spacer {
  height: calc(26vw + env(safe-area-inset-bottom));
}

.loading-state {
  width: 100%;
  padding: 30vw 5vw 0;
  text-align: center;

  .loading-spinner {
    width: 10vw;
    height: 10vw;
    margin: 0 auto 3vw;
    border: 2px solid #ddd;
    border-top-color: #b70030;
    border-radius: 50%;
    animation: spin 1s linear infinite;
  }

  .loading-text {
    font-size: 4vw;
    color: #666;
  }
}

.proposal-list {
  padding: 0 5vw;
}

.loading-more {
  display: flex;
  justify-content: center;
  padding: 4vw 0;

  .loading-more-text {
    font-size: 3.2vw;
    color: #999;
  }
}

.proposal-item {
  @apply bg-white p-4 my-3 shadow-md;
  border-radius: var(--app-component-radius, 5vw);
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
  transition: transform 0.2s ease;
}

.proposal-item:active {
  transform: scale(0.98);
}

.proposal-info {
  flex: 1;
  padding-right: 3vw;
}

.course-name {
  font-size: 4.5vw;
  font-weight: bold;
  color: #333333;
  margin-bottom: 2vw;

  &.changed-field {
    color: #b70030;
  }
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
    border-radius: var(--app-component-radius, 5vw);
  }

  &.changed-field .detail-item {
    background-color: #fff1f0;
    border: 1px solid #ffccc7;
    color: #b70030;
  }
}

.admin-action {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2vw;
}

.admin-btns {
  display: flex;
  flex-direction: column;
  gap: 2vw;
}

.admin-btn {
  width: 18vw;
  height: 7vw;
  border-radius: var(--app-component-radius, 5vw);
  font-size: 3vw;
  line-height: 7vw;
  text-align: center;
  border: none;
  padding: 0;
  
  &.approve {
    background-color: #52c41a;
    color: white;
  }
  
  &.reject {
    background-color: #ff4d4f;
    color: white;
  }
  
  &.withdraw {
    background-color: #fa8c16;
    color: white;
  }
}

.status-tags {
  margin-top: 2vw;
}

.status-tag {
  font-size: 2.8vw;
  padding: 1vw 3vw;
  border-radius: var(--app-component-radius, 5vw);
  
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
}

.proposal-item {
  &.status-approved {
    border-left: 4px solid #52c41a;
  }
  
  &.status-rejected {
    border-left: 4px solid #ff4d4f;
    opacity: 0.7;
  }
}

.fab-group {
  position: fixed;
  bottom: 25vw;
  right: 5vw;
  display: flex;
  flex-direction: column;
  gap: 3vw;
  z-index: 1;
}

.log-btn {
  width: 15vw;
  height: 15vw;
  background-color: #b70030;
  color: white;
  border-radius: 50%;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(183, 0, 48, 0.3);
  
  &:active {
    transform: scale(0.95);
  }
  
  .log-icon {
    font-size: 6vw;
  }
}

.add-btn {
  width: 15vw;
  height: 15vw;
  background: #b70030;
  color: white;
  border-radius: 50%;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(183, 0, 48, 0.3);
  
  &:active {
    transform: scale(0.95);
  }
  
  .plus {
    font-size: 8vw;
    line-height: 1;
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 30vw 0;
  text-align: center;
  
  text {
    font-size: 4vw;
    color: #999;
    margin-bottom: 4vw;
  }
  
  .empty-btn {
    background: #b70030;
    color: white;
    border: none;
    border-radius: var(--app-component-radius, 5vw);
    padding: 2vw 8vw;
    font-size: 3.5vw;
    box-shadow: 0 4px 12px rgba(183, 0, 48, 0.2);
  }
}

.no-more {
  display: flex;
  justify-content: center;
  padding: 3vw 0 6vw;

  .no-more-text {
    font-size: 3vw;
    color: #ccc;
  }
}

.modal-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 200;
  display: flex;
  align-items: flex-end;
}

.modal-content {
  width: 100%;
  background-color: #fff;
  border-radius: var(--app-component-radius, 5vw) var(--app-component-radius, 5vw) 0 0;
  max-height: 80vh;
  overflow-y: auto;
  animation: slideUp 0.3s ease;
}

@keyframes slideUp {
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 32rpx;
  border-bottom: 1rpx solid #f0f0f0;

  .modal-title {
    font-size: 32rpx;
    font-weight: 600;
    color: #333;
  }

  .close-btn {
    font-size: 40rpx;
    color: #999;
    padding: 0 10rpx;
  }
}

.filter-content {
  padding: 24rpx 32rpx;
}

.filter-section {
  margin-bottom: 20rpx;

  .filter-label {
    font-size: 28rpx;
    font-weight: 500;
    color: #333;
    margin-bottom: 16rpx;

    .required-mark {
      color: #ff4d4f;
      font-size: 24rpx;
    }
  }

  .tags-group {
    display: flex;
    flex-wrap: wrap;
    gap: 16rpx;
  }

  .tag-item {
    padding: 12rpx 24rpx;
    background: #f5f5f5;
    border-radius: var(--app-component-radius, 5vw);
    font-size: 26rpx;
    color: #666;
    border: 1px solid transparent;
    transition: all 0.2s;

    &.active {
      background: #fff0f6;
      color: #b70030;
      border-color: #ffadd2;
    }
  }

  .divider {
    height: 1rpx;
    background-color: #f0f0f0;
    margin-top: 24rpx;
  }
}

.form-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 0;

  .input-display {
    flex: 1;
    font-size: 28rpx;
    color: #333;
  }

  .arrow {
    color: #ccc;
    font-size: 36rpx;
    margin-left: 10rpx;
  }
}

.modal-footer {
  display: flex;
  gap: 20rpx;
  padding: 24rpx 32rpx;
  padding-bottom: calc(24rpx + env(safe-area-inset-bottom));
  border-top: 1rpx solid #f0f0f0;

  .reset-btn {
    flex: 1;
    height: 80rpx;
    line-height: 80rpx;
    border-radius: var(--app-component-radius, 5vw);
    background: #f5f5f5;
    color: #666;
    font-size: 28rpx;
    border: none;
  }

  .confirm-btn {
    flex: 1;
    height: 80rpx;
    line-height: 80rpx;
    border-radius: var(--app-component-radius, 5vw);
    background: #b70030;
    color: #fff;
    font-size: 28rpx;
    border: none;
    box-shadow: 0 4px 12px rgba(183, 0, 48, 0.2);
  }
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
</style>
