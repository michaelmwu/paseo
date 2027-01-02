import { createNameTypoMatcher, MAX_TYPO_RESULTS } from "./name-typo";
import { ARCHIVED_AGENTS_PREVIEW_LIMIT } from "@/archived-agents/limits";
import type { PlacedRow } from "@/search";
import type { CommandCenterContribution, CommandCenterSublist } from "./contributions";
import {
  buildContributionSections,
  LEADING_SECTION_BAND,
  PINNED_SECTION_BAND,
  REMOTE_SECTION_BAND,
  type CommandCenterFileResult,
  type CommandCenterResult,
  type CommandCenterMessageResult,
  type CommandCenterResultSection,
  type CommandCenterShowAllResult,
  type CommandCenterWorkspaceResult,
} from "./results";
import type { CommandCenterTab } from "./tabs";
import type { WorkspaceRanker, WorkspaceVisitOrder } from "./workspace-search";

/**
 * How many workspaces All leads with before anything is typed. Background workspaces are left
 * out, as the sidebar leaves them out by default.
 */
const RECENT_WORKSPACE_LIMIT = 3;
/** Archived workspaces on All before Show all archived. */
const ALL_ARCHIVED_PREVIEW_LIMIT = 2;
/** Archived workspaces at the end of Workspaces before Show all archived. */
const WORKSPACES_ARCHIVED_PREVIEW_LIMIT = 3;

export interface CommandCenterSectionTitles {
  recentWorkspaces: string;
  workspaces: string;
  archived: string;
  archivedAgents: string;
  archivedWorkspaces: string;
  moreArchivedAgents: string;
  moreArchivedWorkspaces: string;
  recentlyArchived: string;
  files: string;
  /** Labels the message results when the host returned only the newest of more. */
  limitedMessages?: string;
}

export interface CommandCenterSectionsInput {
  tab: CommandCenterTab;
  /** Active drill-down sub-list, or null when viewing the root tabs. */
  sublist?: CommandCenterSublist | null;
  query: string;
  rankWorkspaces: WorkspaceRanker;
  projects?: readonly CommandCenterContribution[];
  /** The workspaces this device visited, most recent first. Orders Recent and Workspaces. */
  visitOrder: WorkspaceVisitOrder;
  workspaces: readonly CommandCenterWorkspaceResult[];
  /**
   * The archived rows the search placed, in place order. All and Workspaces list them after
   * their workspaces; Archived lists only them. Empty when the view did not search the archive.
   */
  archived: readonly PlacedRow<CommandCenterResult>[];
  /**
   * The latest archived workspaces, taken when the user opened Command Center, switched tab or
   * cleared the field, and held since. Latest archive first. All and Workspaces end with them
   * before anything is typed.
   */
  archivedPreview: readonly CommandCenterWorkspaceResult[];
  /** The user asked for every archived agent, not only the latest few. */
  archivedAgentsExpanded: boolean;
  /** The rows that show the rest of the archive. */
  showAll: {
    /** Opens Archived. Ends the archived preview. */
    archived: CommandCenterShowAllResult;
    /** Lists every archived agent in place. */
    archivedAgents: CommandCenterShowAllResult;
  };
  /**
   * The sidebar's Show background preference. Without a query, Workspaces lists background
   * workspaces only when the sidebar does; a query finds them either way.
   */
  showBackground: boolean;
  /** The open workspace's result ID. Recent workspaces leaves it out: the user is already there. */
  currentWorkspaceId: string | null;
  contributions: readonly CommandCenterContribution[];
  files: readonly CommandCenterFileResult[];
  /** Messages the hosts found for the query, newest first. Empty without a query. */
  messages?: readonly CommandCenterMessageResult[];
  /** The hosts returned only the newest of more matching messages. */
  messagesLimited?: boolean;
  titles: CommandCenterSectionTitles;
}

function recentWorkspacesSection(input: CommandCenterSectionsInput): CommandCenterResultSection {
  const recent = input
    .rankWorkspaces({ workspaces: input.workspaces, query: "", visitOrder: input.visitOrder })
    .filter((workspace) => workspace.id !== input.currentWorkspaceId && !workspace.background)
    .slice(0, RECENT_WORKSPACE_LIMIT);
  return {
    id: "recent-workspaces",
    band: LEADING_SECTION_BAND,
    rank: 0,
    title: input.titles.recentWorkspaces,
    results: recent,
  };
}

/** Active workspaces only; archived results follow in their own sections. */
function workspacesSection(input: CommandCenterSectionsInput): CommandCenterResultSection {
  const listed =
    input.query.trim() || input.showBackground
      ? input.workspaces
      : input.workspaces.filter((workspace) => !workspace.background);
  return {
    id: "workspaces",
    band: PINNED_SECTION_BAND,
    rank: 2,
    title: input.titles.workspaces,
    results: input.rankWorkspaces({
      workspaces: listed,
      query: input.query,
      visitOrder: input.visitOrder,
    }),
  };
}

/** The latest archived workspaces and a row that opens Archived. Null with nothing archived. */
function archivedPreviewSection(input: {
  workspaces: readonly CommandCenterWorkspaceResult[];
  limit: number;
  band: number;
  rank: number;
  title: string;
  showAll: CommandCenterShowAllResult;
}): CommandCenterResultSection | null {
  if (input.workspaces.length === 0) return null;
  return {
    id: "archived-preview",
    band: input.band,
    rank: input.rank,
    title: input.title,
    results: [...input.workspaces.slice(0, input.limit), input.showAll],
  };
}

/**
 * Archived lists every archived agent once something is typed or the user expanded the list.
 * Otherwise it cuts the first run to the latest few, and the list end pages only workspaces.
 */
export function listsEveryArchivedAgent(input: {
  query: string;
  archivedAgentsExpanded: boolean;
}): boolean {
  return Boolean(input.query.trim()) || input.archivedAgentsExpanded;
}

/** The first run of archived agents, cut to the latest few with a row that lists the rest. */
function archivedAgentsRun(
  results: CommandCenterResult[],
  input: CommandCenterSectionsInput,
): CommandCenterResult[] {
  if (listsEveryArchivedAgent(input)) return results;
  if (results.length <= ARCHIVED_AGENTS_PREVIEW_LIMIT) return results;
  return [...results.slice(0, ARCHIVED_AGENTS_PREVIEW_LIMIT), input.showAll.archivedAgents];
}

/**
 * Placed archived rows as sections, below every local one. Consecutive rows from one source are
 * one section, so a late row never lands inside an earlier run. A kind's first run takes its own
 * title and a later run the "more" title. Outside Archived, archived workspaces are titled
 * Archived; on Archived, they are titled only below archived agents, so agents landing after
 * them never put a title above rows already placed.
 */
function archivedSections(input: CommandCenterSectionsInput): CommandCenterResultSection[] {
  const runs: { source: string; results: CommandCenterResult[] }[] = [];
  for (const row of input.archived) {
    const last = runs.at(-1);
    if (last?.source === row.source) last.results.push(row.value);
    else runs.push({ source: row.source, results: [row.value] });
  }
  const archivedTab = !input.sublist && input.tab === "archived";
  const titles = input.titles;
  const seen = new Set<string>();
  let agentsAbove = false;
  const sections = runs.map<CommandCenterResultSection>((run, index) => {
    const first = !seen.has(run.source);
    seen.add(run.source);
    let title: string | undefined;
    let results = run.results;
    if (run.results[0].kind === "archived-agent") {
      title = first ? titles.archivedAgents : titles.moreArchivedAgents;
      if (first && archivedTab) results = archivedAgentsRun(results, input);
      agentsAbove = true;
    } else if (!first) {
      title = titles.moreArchivedWorkspaces;
    } else if (!archivedTab) {
      title = titles.archived;
    } else if (agentsAbove) {
      title = titles.archivedWorkspaces;
    }
    return {
      id: `archived:${index}:${run.source}`,
      band: REMOTE_SECTION_BAND,
      rank: index,
      title,
      results,
    };
  });
  return sections;
}

function filesSection(
  input: CommandCenterSectionsInput,
  options: { hideTitle?: boolean } = {},
): CommandCenterResultSection {
  // File rows are matched by the daemon, so they carry no client-side score and cannot be
  // relevance-compared against the rows that do. Pinning them keeps the section comparator
  // total: band is decided before any score is read.
  return {
    id: "files",
    band: PINNED_SECTION_BAND,
    rank: 4,
    title: options.hideTitle ? undefined : input.titles.files,
    results: input.files,
  };
}

function present(section: CommandCenterResultSection | null): CommandCenterResultSection[] {
  return section ? [section] : [];
}

function messagesSection(input: CommandCenterSectionsInput): CommandCenterResultSection {
  // Hosts order messages newest first; the client has no score to rank them by.
  return {
    id: "messages",
    band: PINNED_SECTION_BAND,
    rank: 5,
    title: input.messagesLimited ? input.titles.limitedMessages : undefined,
    results: input.query.trim() ? (input.messages ?? []) : [],
  };
}

/**
 * The sections the current Command Center view shows. When a sub-list is active it owns the
 * whole list; otherwise All mixes top-level results and leads with recent workspaces until
 * something is typed, while Workspaces, Archived, and Actions list their own kind.
 */
export function buildCommandCenterSections(
  input: CommandCenterSectionsInput,
): CommandCenterResultSection[] {
  const sections = buildStrongSections(input);
  const { tab, sublist, query, workspaces, rankWorkspaces, projects = [] } = input;
  if (sublist || (tab !== "all" && tab !== "workspaces" && tab !== "projects")) return sections;
  const matchesName = createNameTypoMatcher(query);
  if (!matchesName) return sections;

  const strongIds = new Set(sections.flatMap((section) => section.results.map((row) => row.id)));
  const projectMatches: CommandCenterContribution[] = [];
  if (tab !== "workspaces") {
    for (const project of projects) {
      const { presentation } = project;
      if (strongIds.has(project.id) || presentation.kind !== "action") continue;
      if (matchesName(presentation.title)) projectMatches.push(project);
      if (projectMatches.length === MAX_TYPO_RESULTS) break;
    }
  }
  const projectRows = buildContributionSections(projectMatches, "", {
    includeQueryOnly: true,
    hideSectionTitle: true,
  }).flatMap((section) => section.results);
  const workspaceRows =
    tab === "projects"
      ? []
      : rankWorkspaces.typos(workspaces, strongIds, matchesName, input.visitOrder);
  const results = [...projectRows, ...workspaceRows];
  if (results.length === 0) return sections;

  // Existing sections, including archived matches, retain their ranking and keyboard order.
  return [...sections, { id: "name-typos", band: REMOTE_SECTION_BAND + 1, rank: 0, results }];
}

function buildStrongSections(input: CommandCenterSectionsInput): CommandCenterResultSection[] {
  if (input.sublist) {
    if (input.sublist.kind === "workspace-files") {
      return [filesSection(input, { hideTitle: true })];
    }
    return buildContributionSections(input.sublist.items, input.query, {
      includeQueryOnly: true,
      hideSectionTitle: true,
    });
  }
  switch (input.tab) {
    case "all": {
      const actions = buildContributionSections(input.contributions, input.query);
      if (input.query.trim()) {
        const projects = buildContributionSections(input.projects ?? [], input.query);
        return [...actions, ...projects, workspacesSection(input), ...archivedSections(input)];
      }
      const archivedPreview = archivedPreviewSection({
        workspaces: input.archivedPreview,
        limit: ALL_ARCHIVED_PREVIEW_LIMIT,
        band: LEADING_SECTION_BAND,
        rank: 1,
        title: input.titles.recentlyArchived,
        showAll: input.showAll.archived,
      });
      return [recentWorkspacesSection(input), ...present(archivedPreview), ...actions];
    }
    case "workspaces": {
      if (input.query.trim()) return [workspacesSection(input), ...archivedSections(input)];
      const archivedPreview = archivedPreviewSection({
        workspaces: input.archivedPreview,
        limit: WORKSPACES_ARCHIVED_PREVIEW_LIMIT,
        band: PINNED_SECTION_BAND,
        rank: 3,
        title: input.titles.archivedWorkspaces,
        showAll: input.showAll.archived,
      });
      return [workspacesSection(input), ...present(archivedPreview)];
    }
    case "projects":
      return buildContributionSections(input.projects ?? [], input.query, {
        includeQueryOnly: true,
        hideSectionTitle: true,
      });
    case "archived":
      return archivedSections(input);
    case "messages":
      return [messagesSection(input)];
    case "actions":
      return buildContributionSections(input.contributions, input.query, {
        includeQueryOnly: true,
      });
  }
}
