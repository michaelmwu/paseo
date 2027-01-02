import { expect, it } from "vitest";
import type { ProjectDescriptor } from "@/stores/session-store";
import { assignmentProjectChoices, filterAssignmentProjects } from "./assignment-project-choices";

function project(name: string, root = "/projects/" + name): ProjectDescriptor {
  return {
    projectId: name,
    projectDisplayName: name,
    projectCustomName: null,
    projectRootPath: root,
    projectKind: "non_git",
  };
}

it("suggests parent then most specific containing folder and keeps each choice once", () => {
  const parent = project("Parent"),
    root = project("Root", "C:\\Work"),
    nested = project("Nested", "c:/work/area/");
  const other = project("Alphabet"),
    titleMatch = project("Mobile");
  const result = assignmentProjectChoices(
    [other, root, titleMatch, parent, nested],
    { workspaceDirectory: "C:/WORK/area/child", title: "Mobile tests", name: "Scratch" },
    parent.projectId,
    [other.projectId],
  );
  expect(result.suggested).toEqual([parent, nested, root]);
  expect(result.others).toEqual([other, titleMatch]);
});

it("prefers words in the workspace title to recent visits and skips unrelated suggestions", () => {
  const alpha = project("Alpha", "/repo/api"),
    beta = project("Beta"),
    tools = project("Release tools");
  const workspace = {
    workspaceDirectory: "/repo/api-utils/tmp",
    title: "Review release checklist",
    name: "Scratch",
  };
  expect(
    assignmentProjectChoices([alpha, beta, tools], workspace, null, [beta.projectId]).suggested,
  ).toEqual([tools, beta]);
  expect(assignmentProjectChoices([beta, alpha], workspace, null, [])).toMatchObject({
    suggested: [],
    others: [alpha, beta],
  });
});

it("finds all terms across the name and path, including Windows separators", () => {
  const app = project("App Shell", "C:\\src\\desktop"),
    api = project("Api", "C:\\src\\api");
  expect(filterAssignmentProjects([app, api], "  SHELL src/desK ")).toEqual([app]);
  expect(filterAssignmentProjects([app, api], "SRC\\API")).toEqual([api]);
  expect(filterAssignmentProjects([app, api], "missing")).toEqual([]);
});
