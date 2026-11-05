import { Octokit } from "@octokit/core";
import type { Endpoints } from "@octokit/types";
import { GITHUB_PAT } from "astro:env/server";

const USERNAME = "MattCrouch";
export const GITHUB_PROFILE = `https://github.com/${USERNAME}`;

type Event = Endpoints["GET /users/{username}/events"]["response"]["data"][number];

const actions: { [type: string]: { [action: string]: string } | string } = {
  CommitCommentEvent: {
    created: "Left a comment in",
  },
  CreateEvent: "Created",
  DeleteEvent: "Deleted",
  ForkEvent: "Forked",
  GollumEvent: {
    created: "Created a wiki page in",
    edited: "Edited a wiki page in",
    deleted: "Deleted a wiki page in",
  },
  IssueCommentEvent: {
    created: "Left a comment in",
    edited: "Edited a comment in",
    deleted: "Deleted a comment in",
  },
  IssuesEvent: {
    opened: "Opened an issue in",
    edited: "Edited an issue in",
    closed: "Closed an issue in",
    reopened: "Reopened an issue in",
    assigned: "Assigned an issue in",
    unassigned: "Unassigned an issue in",
    labeled: "Labelled an issue in",
    unlabeled: "Unlabelled an issue in",
  },
  MemberEvent: {
    added: "Joined",
    edited: "Changed memberships in",
  },
  PublicEvent: "Went public with",
  PullRequestEvent: {
    opened: "Opened a pull request in",
    edited: "Edited a pull request in",
    closed: "Closed a pull request in",
    reopened: "Reopend a pull request in",
    assigned: "Assigned a pull request in",
    unassigned: "Unassigned a pull request in",
    review_requested: "Requested a review in",
    review_request_removed: "Removed a review request in",
    labeled: "Labeled a pull request in",
    unlabeled: "Unlabeled a pull request in",
    synchronize: "Synchronised a pull request in",
  },
  PullRequestReviewEvent: {
    created: "Requested a review in",
  },
  PullRequestReviewCommentEvent: {
    created: "Left a comment in",
  },
  PullRequestReviewThreadEvent: {
    resolved: "Resolved a comment in",
    unresolved: "Unresolved a comment in",
  },
  PushEvent: "Pushed to",
  ReleaseEvent: {
    created: "Released",
  },
  WatchEvent: {
    started: "Started watching",
  },
};

const getContext = (event: Event): string | null => {
  if (!("ref_type" in event.payload)) {
    return null;
  }

  switch (event.type) {
    case "CreateEvent":
      if (event.payload.ref_type === "tag") {
        return "a tag";
      }
      if (event.payload.ref_type === "branch") {
        return "a branch";
      }
      return "a repository";
    case "DeleteEvent":
      if (event.payload.ref_type === "tag") {
        return "a tag";
      }
      return "a branch";
  }

  return null;
};

const getAction = (event: Event): string => {
  const type = event.type;
  const action = "action" in event.payload ? event.payload.action : undefined;

  if (type === null || !actions[type]) {
    throw new Error("Unknown type provided by GitHub");
  }

  if (action !== undefined) {
    if (typeof actions[type] === "string" || !actions[type][action]) {
      throw new Error("Unknown action provided by GitHub");
    }

    const actionString = actions[type][action];
    const actionContext = getContext(event);

    return [actionString, actionContext].join(" ");
  } else {
    if (typeof actions[type] === "object") {
      throw new Error(
        "An action was provided by GitHub for a type that doesn't have actions",
      );
    }

    const actionString = actions[type];
    const actionContext = getContext(event);

    return [actionString, actionContext].join(" ");
  }
};

// Prioritise events that are positive or neutral
const priorityOrder = [
  "PublicEvent",
  "IssuesEvent",
  "PullRequestReviewEvent",
  "PullRequestReviewCommentEvent",
  "PullRequestReviewThreadEvent",
  "CreateEvent",
  "PushEvent",
  "PullRequestEvent",
  "CommitCommentEvent",
  "ReleaseEvent",
  "WatchEvent",
  "IssueCommentEvent",
  "ForkEvent",
  "GollumEvent",
  "MemberEvent",
  "DeleteEvent",
];

const byPriority = (a: Event, b: Event) => {
  const aIndex = priorityOrder.indexOf(a.type!);
  const bIndex = priorityOrder.indexOf(b.type!);
  const byDate = new Date(b.created_at!).getTime() - new Date(a.created_at!).getTime();
  if (aIndex === -1 && bIndex === -1) return byDate;
  if (aIndex === -1) return 1;
  if (bIndex === -1) return -1;
  return aIndex - bIndex || byDate;
};

export interface ContributionDay {
  date: string;
  count: number;
  /** 0 (none) to 4 (busiest), as GitHub's own graph shades them. */
  level: 0 | 1 | 2 | 3 | 4;
}

export interface GitHubActivity {
  /** e.g. "Pushed to MattCrouch/MattCrouch.net" */
  latest: string | null;
  total: number;
  days: ContributionDay[];
}

const LEVELS: Record<string, ContributionDay["level"]> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

const getLatestEvent = async (octokit: Octokit) => {
  try {
    const { data } = await octokit.request("GET /users/{username}/events", {
      headers: { "X-GitHub-Api-Version": "2022-11-28" },
      username: USERNAME,
    });
    const event = [...data].sort(byPriority)[0];
    if (!event) return null;
    const target = event.public ? event.repo.name : "a private repository";
    return `${getAction(event)} ${target}`.replace(/\s+/g, " ").trim();
  } catch {
    return null;
  }
};

/** The last ~26 weeks of contributions, plus the most interesting recent event. */
export const getGitHubActivity = async (weeks = 26): Promise<GitHubActivity | null> => {
  if (!GITHUB_PAT) return null;
  const octokit = new Octokit({ auth: GITHUB_PAT });

  try {
    const to = new Date();
    const from = new Date(to);
    from.setUTCDate(from.getUTCDate() - weeks * 7);

    const [calendar, latest] = await Promise.all([
      octokit.graphql<{
        user: {
          contributionsCollection: {
            contributionCalendar: {
              weeks: { contributionDays: { date: string; contributionCount: number; contributionLevel: string }[] }[];
            };
          };
        };
      }>(
        `query($login: String!, $from: DateTime!, $to: DateTime!) {
          user(login: $login) {
            contributionsCollection(from: $from, to: $to) {
              contributionCalendar {
                weeks { contributionDays { date contributionCount contributionLevel } }
              }
            }
          }
        }`,
        { login: USERNAME, from: from.toISOString(), to: to.toISOString() },
      ),
      getLatestEvent(octokit),
    ]);

    const days = calendar.user.contributionsCollection.contributionCalendar.weeks
      .flatMap((week) => week.contributionDays)
      .map((day) => ({
        date: day.date,
        count: day.contributionCount,
        level: LEVELS[day.contributionLevel] ?? 0,
      }));

    return { latest, total: days.reduce((sum, day) => sum + day.count, 0), days };
  } catch {
    return null;
  }
};
