import type { DtoCourseVO, DtoTeacherVO } from "@/api/data-contracts";
import { navigateToPage } from "@/utils/navigation";

export function useChoose() {
  const keyword = shallowRef("");
  type Course = DtoCourseVO & { teacherList: DtoTeacherVO[]; tagCount: Record<string, number> };
  const rows = ref<{ courses: Course[] }[]>([]);

  const page = ref(1);

  function search(p: number) {
    if (keyword.value.length > 0) {
      http.CourseController.searchCreate({
        keyword: keyword.value,
        type: "teacher",
        page: p,
        pageSize: 5
      }).then((res) => {
        const courses = (res.data.data?.courses ?? []).map(course => ({
          ...course,
          teacherList: course.teachers ?? [],
          tagCount: course.tagCount ?? {}
        }));
        rows.value = [...rows.value, { courses }];
      });
    }
  }
  function jump(id?: string) {
    if (!id) return;
    navigateToPage({
      url: `/pages/course/index/index?id=${id}`
    });
  }

  watch([page], () => {
    search(page.value);
  });
  watch([keyword], () => {
    rows.value = [];
    search(page.value);
  });

  return {
    keyword,
    rows,
    page,
    search,
    jump
  };
}
