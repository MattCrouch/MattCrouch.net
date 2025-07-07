import { Result } from "@/types/socials";
import { Octokit } from "@octokit/core";
import { Endpoints } from "@octokit/types";

const API_KEY = process.env.GITHUB_PAT!;

const octokit = new Octokit({
  auth: API_KEY,
});

type Event =
  Endpoints["GET /users/{username}/events"]["response"]["data"][number];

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
  // Types for the payload are not well defined 😬
  const payload = event.payload as any;

  switch (event.type) {
    case "CreateEvent":
      if (payload.ref_type === "tag") {
        return "a tag";
      }
      if (payload.ref_type === "branch") {
        return "a branch";
      }
      return "a repository";
    case "DeleteEvent":
      if (payload.ref_type === "tag") {
        return "a tag";
      }
      return "a branch";
  }

  return null;
};

const getAction = (event: Event): string => {
  const type = event.type;
  const action = event.payload.action;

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

const createResultForEvent = (event: Event): Result => {
  const action = getAction(event);

  let target = "a private repository";

  if (event.public) {
    target = event.repo.name;
  }

  return {
    path: "https://www.github.com/MattCrouch",
    title: `${action} ${target}`,
  };
};

const getGithub = async (): Promise<Result | null> => {
  try {
    const result = await octokit.request("GET /users/{username}/events", {
      headers: {
        "X-GitHub-Api-Version": "2022-11-28",
      },
      username: "MattCrouch",
    });

    return createResultForEvent(result.data[0]);
  } catch {
    return null;
  }
};

export default getGithub;
