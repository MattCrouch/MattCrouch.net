import { GITHUB_PAT } from "astro:env/server";
import { TIMEOUT_MS, logFailure } from "./cache.ts";

import { GITHUB_USER } from "#data/site.ts";

export interface Project {
  name: string;
  description: string | null;
  url: string;
  stars: number;
  pushedAt: Date;
  /** Latest commit headline on the default branch. */
  commit: string | null;
  /** Share of the codebase by language, largest first, adding up to 100. */
  languages: { name: string; percent: number }[];
}

interface GraphQLResponse {
  /** Problems come back as a 200 with these, and without the data. */
  errors?: { type?: string }[];
  data?: {
    user: {
      repositories: {
        nodes: {
          name: string;
          description: string | null;
          url: string;
          stargazerCount: number;
          pushedAt: string;
          languages: { totalSize: number; edges: { size: number; node: { name: string } }[] };
          defaultBranchRef: { target: { messageHeadline?: string } | null } | null;
        }[];
      };
    } | null;
  } | null;
}

const QUERY = `query($login: String!) {
  user(login: $login) {
    repositories(first: 1, privacy: PUBLIC, isFork: false, ownerAffiliations: OWNER, orderBy: { field: PUSHED_AT, direction: DESC }) {
      nodes {
        name description url stargazerCount pushedAt
        languages(first: 4, orderBy: { field: SIZE, direction: DESC }) { totalSize edges { size node { name } } }
        defaultBranchRef { target { ... on Commit { messageHeadline } } }
      }
    }
  }
}`;

/** The most recently pushed public repo of mine (not a fork). */
export const getLatestProject = async (): Promise<Project | null> => {
  if (!GITHUB_PAT) {
    logFailure("github", "GITHUB_PAT isn't set");
    return null;
  }

  try {
    const response = await fetch("https://api.github.com/graphql", {
      method: "POST",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { Authorization: `Bearer ${GITHUB_PAT}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query: QUERY, variables: { login: GITHUB_USER } }),
    });
    if (!response.ok) {
      logFailure("github", `latest project: ${response.status}`);
      return null;
    }
    const { data, errors } = (await response.json()) as GraphQLResponse;
    if (errors || !data?.user) {
      logFailure("github", `latest project: ${errors?.map(({ type }) => type ?? "error").join(", ") ?? "no user"}`);
      return null;
    }

    const repo = data.user.repositories.nodes[0];
    if (!repo) {
      return null;
    }

    const { totalSize, edges } = repo.languages;
    const languages = edges.map(({ size, node }) => ({
      name: node.name,
      percent: totalSize ? Math.round((size / totalSize) * 100) : 0,
    }));

    return {
      name: repo.name,
      description: repo.description,
      url: repo.url,
      stars: repo.stargazerCount,
      pushedAt: new Date(repo.pushedAt),
      commit: repo.defaultBranchRef?.target?.messageHeadline ?? null,
      languages: languages.filter((language) => language.percent > 0),
    };
  } catch (error) {
    logFailure("github", error);
    return null;
  }
};
