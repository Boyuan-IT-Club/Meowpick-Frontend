// Only retire obsolete generated modules after a successful API generation.
import { readFile, rename } from "node:fs/promises";

for (const name of ["ActionApi", "Admin", "Api", "CommentApi", "CourseApi", "Courses",
  "ProposalLogs", "SearchController", "TeacherApi", "UserApi"]) {
  const file = new URL(`../src/api/${name}.ts`, import.meta.url);
  try {
    const source = await readFile(file, "utf8");
    if (source.includes("THIS FILE WAS GENERATED VIA SWAGGER-TYPESCRIPT-API")) {
      await rename(file, new URL(`${name}.ts.legacy-${Date.now()}`, file));
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
