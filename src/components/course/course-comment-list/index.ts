import type { CommentVO } from "@/api/data-contracts";

type Props = {
  id: string;
};

export function useCourseComment(p: Props) {
  const FIRST_PAGE = 1;
  const page = shallowRef(FIRST_PAGE);
  const list = ref<{ [key: string]: CommentVO }>({});
  let query = true;

  function fetch(id: string, page: number) {
    if (page === FIRST_PAGE) {
      query = true;
    }
    if (query) {
      http.CommentController.commentQueryList({ courseId: id, page, pageSize: 10 }).then((res) => {
        const responseData = res.data.data || res.data;
        responseData?.rows?.forEach((comment) => {
          list.value[comment.id!] = comment;
        });
        query = Object.values(list.value).length < (responseData?.total ?? 0);
      });
    }
  }

  function like(target: string) {
    list.value[target].relation!.like = !list.value[target].relation!.like;
    list.value[target].relation!.like_cnt! += list.value[target].relation!.like
      ? 1
      : -1;
    http.ActionController.like(target, {});
  }

  function next() {
    page.value++;
  }

  watchEffect(() => {
    if (p.id != "") {
      fetch(p.id, page.value);
    }
  });

  return {
    list,
    page,
    like,
    next,
    fetch
  };
}
