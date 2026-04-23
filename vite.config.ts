import { defineConfig } from "vite";

const repositoryName = process.env.GITHUB_REPOSITORY?.split("/")[1] ?? "";
const isGithubPagesBuild = process.env.GITHUB_ACTIONS === "true" && repositoryName.length > 0;

export default defineConfig({
  base: isGithubPagesBuild ? `/${repositoryName}/` : "/",
});
