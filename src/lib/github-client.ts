// ============================================================================
// GitHub Client — Octokit wrapper for GitHub Projects board
// ============================================================================

import { Octokit } from "@octokit/rest";
import type { BoardItem } from "@/types";

function getSettings() {
  const raw = localStorage.getItem("fozikio-settings");
  if (!raw) return null;
  return JSON.parse(raw) as {
    githubToken: string;
    githubOwner: string;
    githubBoard: number;
  };
}

let octokitInstance: Octokit | null = null;

function getOctokit(): Octokit {
  const settings = getSettings();
  if (!settings?.githubToken) {
    throw new Error("GitHub token not configured. Open Settings.");
  }
  if (!octokitInstance) {
    octokitInstance = new Octokit({ auth: settings.githubToken });
  }
  return octokitInstance;
}

/** Reset cached Octokit instance (call after settings change) */
export function resetGithubClient(): void {
  octokitInstance = null;
}

/**
 * Fetch board items from GitHub Projects v2 via GraphQL.
 * Returns items with status, labels, and linked PR info.
 */
export async function fetchBoardItems(): Promise<BoardItem[]> {
  const settings = getSettings();
  if (!settings?.githubOwner || !settings?.githubBoard) {
    throw new Error("GitHub owner/board not configured. Open Settings.");
  }

  const octokit = getOctokit();

  // Use GraphQL for Projects v2 — REST doesn't support project items well
  const query = `
    query($owner: String!, $number: Int!) {
      user(login: $owner) {
        projectV2(number: $number) {
          items(first: 50) {
            nodes {
              id
              fieldValueByName(name: "Status") {
                ... on ProjectV2ItemFieldSingleSelectValue {
                  name
                }
              }
              content {
                ... on Issue {
                  title
                  number
                  url
                  labels(first: 10) {
                    nodes { name }
                  }
                  assignees(first: 5) {
                    nodes { login }
                  }
                  linkedBranches(first: 1) {
                    nodes {
                      ref { name }
                    }
                  }
                }
                ... on PullRequest {
                  title
                  number
                  url
                  state
                  labels(first: 10) {
                    nodes { name }
                  }
                  assignees(first: 5) {
                    nodes { login }
                  }
                }
              }
            }
          }
        }
      }
    }
  `;

  const result = await octokit.graphql<{
    user: {
      projectV2: {
        items: {
          nodes: Array<{
            id: string;
            fieldValueByName: { name: string } | null;
            content: {
              title: string;
              number: number;
              url: string;
              state?: string;
              labels: { nodes: Array<{ name: string }> };
              assignees: { nodes: Array<{ login: string }> };
            } | null;
          }>;
        };
      };
    };
  }>(query, {
    owner: settings.githubOwner,
    number: settings.githubBoard,
  });

  const items = result.user.projectV2.items.nodes;

  return items
    .filter((item) => item.content !== null)
    .map((item) => ({
      id: item.id,
      title: item.content!.title,
      status: item.fieldValueByName?.name ?? "No Status",
      labels: item.content!.labels.nodes.map((l) => l.name),
      assignees: item.content!.assignees.nodes.map((a) => a.login),
      url: item.content!.url,
      number: item.content!.number,
    }));
}
