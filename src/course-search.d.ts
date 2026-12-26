import "./api/data-contracts";

// The search handler also binds these two form fields, omitted by OpenAPI.
declare module "./api/data-contracts" {
  interface DtoListCoursesReq {
    keyword: string;
    type: "course" | "teacher" | "department" | "category";
  }
}
