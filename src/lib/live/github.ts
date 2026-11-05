import { Octokit } from "@octokit/core";
import { GITHUB_PAT } from "astro:env/server";

const USERNAME = "MattCrouch";
export const GITHUB_PROFILE = `https://github.com/${USERNAME}`;

export interface Project {
  name: string;
  description: string | null;
  url: string;
  homepage: string | null;
  stars: number;
  pushedAt: Date;
  /** Latest commit headline on the default branch. */
  commit: string | null;
  /** Share of the codebase by language, largest first, adding up to 100. */
  languages: { name: string; percent: number }[];
}

interface Response {
  user: {
    repositories: {
      nodes: {
        name: string;
        description: string | null;
        url: string;
        homepageUrl: string | null;
        stargazerCount: number;
        pushedAt: string;
        languages: { totalSize: number; edges: { size: number; node: { name: string } }[] };
        defaultBranchRef: { target: { messageHeadline?: string } | null } | null;
      }[];
    };
  };
}

/** The most recently pushed public repo of mine (not a fork). */
export const getLatestProject = async (): Promise<Project | null> => {
  if (!GITHUB_PAT) return null;
  const octokit = new Octokit({ auth: GITHUB_PAT });

  try {
    const { user } = await octokit.graphql<Response>(
      `query($login: String!) {
        user(login: $login) {
          repositories(first: 1, privacy: PUBLIC, isFork: false, ownerAffiliations: OWNER, orderBy: { field: PUSHED_AT, direction: DESC }) {
            nodes {
              name description url homepageUrl stargazerCount pushedAt
              languages(first: 4, orderBy: { field: SIZE, direction: DESC }) { totalSize edges { size node { name } } }
              defaultBranchRef { target { ... on Commit { messageHeadline } } }
            }
          }
        }
      }`,
      { login: USERNAME },
    );

    const repo = user.repositories.nodes[0];
    if (!repo) return null;

    const { totalSize, edges } = repo.languages;
    const languages = edges.map(({ size, node }) => ({
      name: node.name,
      percent: totalSize ? Math.round((size / totalSize) * 100) : 0,
    }));

    return {
      name: repo.name,
      description: repo.description,
      url: repo.url,
      homepage: repo.homepageUrl || null,
      stars: repo.stargazerCount,
      pushedAt: new Date(repo.pushedAt),
      commit: repo.defaultBranchRef?.target?.messageHeadline ?? null,
      languages: languages.filter((language) => language.percent > 0),
    };
  } catch {
    return null;
  }
};
