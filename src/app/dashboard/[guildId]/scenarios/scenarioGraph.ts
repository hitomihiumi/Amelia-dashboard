import type { MessageKey } from "@/i18n/messages";
import type {
  ScenarioActionType,
  ScenarioCondition,
  ScenarioCustom,
  ScenarioStep,
  ScenarioTriggerType,
} from "@/lib/db/types";
import { MarkerType } from "@xyflow/react";
import type { Edge, Node } from "@xyflow/react";
import type { IconName } from "@/resources/icons";
import {
  type InteractionLibrary,
  actionOutcomes,
  awaitedComponents,
  componentIdOfHandle,
  continuationTargetIds,
  interactionHandleId,
  outcomeHandleId,
  outcomeOfHandle,
} from "./scenarioInteractions";

/** Node id reserved for the trigger source (always rendered as a visual entry point). */
export const TRIGGER_NODE_ID = "__trigger__";

/** Node ids of the extra triggers (`scenario.extraTriggers`): `__trigger__:<trigger id>`. */
const EXTRA_TRIGGER_PREFIX = `${TRIGGER_NODE_ID}:`;

export function extraTriggerNodeId(triggerId: string): string {
  return `${EXTRA_TRIGGER_PREFIX}${triggerId}`;
}

export function extraTriggerIdOfNode(nodeId: string): string | null {
  return nodeId.startsWith(EXTRA_TRIGGER_PREFIX) ? nodeId.slice(EXTRA_TRIGGER_PREFIX.length) : null;
}

/** The main trigger node or the node of an extra trigger. */
export function isTriggerNodeId(nodeId: string): boolean {
  return nodeId === TRIGGER_NODE_ID || nodeId.startsWith(EXTRA_TRIGGER_PREFIX);
}

export type ScenarioNodeData = {
  kind: "trigger" | "step";
  actionType?: ScenarioActionType;
  step?: ScenarioStep;
  /** Trigger nodes: the extra trigger the node stands for; absent on the main trigger. */
  triggerId?: string;
};

export type ScenarioEdgeData = {
  /**
   * "default" = trigger→step (entry, not stored as onSuccess/onFailure); "success" / "fail" = step→step;
   * "interaction" = the answer to a modal / button / select menu a step showed → the step that
   * continues from it (stored in `onInteraction[componentId]`).
   */
  branch: "success" | "fail" | "default" | "interaction" | "outcome";
  /** Only for "interaction": the modal / button / select menu whose answer this edge carries. */
  componentId?: string;
  /** Only for "outcome": the outcome of the action this edge carries (stored in `onOutcome`). */
  outcome?: string;
};

const ANSWER_EDGE_COLOR = "#4c8dff";
const OUTCOME_EDGE_COLOR = "#d99a2b";

const ARROW_MARKER = { type: MarkerType.ArrowClosed as const, width: 16, height: 16 };

/**
 * Convert a `ScenarioCustom.steps` array plus trigger to ReactFlow nodes/edges.
 * The trigger node is always present as a visual canvas entry point.
 *
 * The trigger→step edge is never persisted on `ScenarioStep` (there's no field
 * for it), and the bot's runner falls through to "the next step in `order`"
 * whenever a step has no explicit `onSuccess` — scenarios authored via the
 * bot's own `/scenario` command rely entirely on this fallback and never set
 * onSuccess/onFailure at all. Both edge kinds are therefore synthesised here
 * so the canvas reflects actual execution order instead of showing detached
 * nodes for every scenario that doesn't explicitly wire every link.
 *
 * A scenario that wires answers (`onInteraction`) is the exception: the bot then runs strictly
 * along the links, so nothing is synthesised and each chain ends where its last link ends.
 */
export function stepsToNodesEdges(scenario: ScenarioCustom): {
  nodes: Node<ScenarioNodeData>[];
  edges: Edge<ScenarioEdgeData>[];
} {
  const triggerNode: Node<ScenarioNodeData> = {
    id: TRIGGER_NODE_ID,
    type: "scenarioTrigger",
    position: { x: 0, y: 200 },
    data: { kind: "trigger" },
    deletable: false,
  };

  const sortedSteps = [...scenario.steps].sort((a, b) => a.order - b.order);
  const stepNodes: Node<ScenarioNodeData>[] = sortedSteps.map((step, i) => ({
    id: step.id,
    type: "scenarioStep",
    position: { x: 320 + (i % 4) * 300, y: 40 + (i % 3) * 160 },
    data: { kind: "step" as const, actionType: step.action.type, step },
  }));

  const edges: Edge<ScenarioEdgeData>[] = [];
  const targeted = new Set<string>();
  const explicitLinksOnly = continuationTargetIds(sortedSteps, scenario.extraTriggers).size > 0;
  const stepIds = new Set(sortedSteps.map((s) => s.id));

  // Extra triggers: one node each below the main trigger, linked to the step it starts at
  const extraNodes: Node<ScenarioNodeData>[] = (scenario.extraTriggers ?? []).map((trigger, i) => ({
    id: extraTriggerNodeId(trigger.id),
    type: "scenarioTrigger",
    position: { x: 0, y: 340 + i * 110 },
    data: { kind: "trigger", triggerId: trigger.id },
    deletable: false,
  }));
  for (const trigger of scenario.extraTriggers ?? []) {
    if (!trigger.stepId || !stepIds.has(trigger.stepId)) continue;
    edges.push(makeTriggerEdge(extraTriggerNodeId(trigger.id), trigger.stepId));
    targeted.add(trigger.stepId);
  }

  for (let i = 0; i < sortedSteps.length; i++) {
    const step = sortedSteps[i];
    const nextStep = sortedSteps[i + 1];

    for (const [componentId, target] of Object.entries(step.onInteraction ?? {})) {
      if (!stepIds.has(target)) continue;
      edges.push(makeInteractionEdge(step.id, target, componentId));
      targeted.add(target);
    }

    const outcomes = new Set(actionOutcomes(step.action));
    for (const [outcome, target] of Object.entries(step.onOutcome ?? {})) {
      if (!stepIds.has(target) || !outcomes.has(outcome)) continue;
      edges.push(makeOutcomeEdge(step.id, target, outcome));
      targeted.add(target);
    }

    if (step.onSuccess) {
      edges.push(makeEdge(step.id, step.onSuccess, "success"));
      targeted.add(step.onSuccess);
    } else if (nextStep && !explicitLinksOnly) {
      // No explicit link — mirror the runner's "next step in order" fallback.
      edges.push(makeEdge(step.id, nextStep.id, "success"));
      targeted.add(nextStep.id);
    }

    if (step.onFailure) {
      edges.push(makeEdge(step.id, step.onFailure, "fail"));
      targeted.add(step.onFailure);
    }
  }

  // Wire the trigger to the first step nothing else points to, so the entry
  // point is visible even though it's never actually stored anywhere.
  const entryStep = sortedSteps.find((s) => !targeted.has(s.id)) ?? sortedSteps[0];
  if (entryStep) edges.push(makeTriggerEdge(TRIGGER_NODE_ID, entryStep.id));

  return { nodes: [triggerNode, ...extraNodes, ...stepNodes], edges };
}

function makeTriggerEdge(source: string, target: string): Edge<ScenarioEdgeData> {
  return {
    id: `e-${source}-${target}-default`,
    source,
    target,
    sourceHandle: "success",
    targetHandle: "in",
    type: "smoothstep",
    data: { branch: "default" },
    markerEnd: ARROW_MARKER,
    className: "scenario-edge scenario-edge-default",
  };
}

function makeOutcomeEdge(source: string, target: string, outcome: string): Edge<ScenarioEdgeData> {
  return {
    id: `e-${source}-${target}-outcome-${outcome}`,
    source,
    target,
    sourceHandle: outcomeHandleId(outcome),
    targetHandle: "in",
    type: "smoothstep",
    data: { branch: "outcome", outcome },
    markerEnd: { ...ARROW_MARKER, color: OUTCOME_EDGE_COLOR },
    style: { stroke: OUTCOME_EDGE_COLOR },
    className: "scenario-edge scenario-edge-outcome",
  };
}

/** Where each extra trigger starts, read from the canvas: `{ [trigger id]: step id }`. */
export function extraTriggerStarts(edges: Edge<ScenarioEdgeData>[]): Record<string, string> {
  const starts: Record<string, string> = {};
  for (const e of edges) {
    const triggerId = extraTriggerIdOfNode(e.source);
    if (triggerId) starts[triggerId] = e.target;
  }
  return starts;
}

function makeEdge(
  source: string,
  target: string,
  branch: "success" | "fail",
): Edge<ScenarioEdgeData> {
  return {
    id: `e-${source}-${target}-${branch}`,
    source,
    target,
    sourceHandle: branch,
    targetHandle: "in",
    type: "smoothstep",
    data: { branch },
    markerEnd: ARROW_MARKER,
    label: branch === "success" ? "✓" : branch === "fail" ? "✗" : undefined,
    className: `scenario-edge scenario-edge-${branch}`,
  };
}

function makeInteractionEdge(
  source: string,
  target: string,
  componentId: string,
): Edge<ScenarioEdgeData> {
  return {
    id: `e-${source}-${target}-interaction-${componentId}`,
    source,
    target,
    sourceHandle: interactionHandleId(componentId),
    targetHandle: "in",
    type: "smoothstep",
    data: { branch: "interaction", componentId },
    markerEnd: { ...ARROW_MARKER, color: ANSWER_EDGE_COLOR },
    style: { stroke: ANSWER_EDGE_COLOR },
    className: "scenario-edge scenario-edge-interaction",
  };
}

/** Marker shape used when a user draws a fresh edge on the canvas. */
export function canvasEdge(conn: {
  source: string;
  target: string;
  sourceHandle: string | null;
  targetHandle: string | null;
}): Edge<ScenarioEdgeData> {
  const handle = conn.sourceHandle ?? undefined;
  const fromTrigger = isTriggerNodeId(conn.source);
  const componentId = componentIdOfHandle(handle);
  if (componentId && !fromTrigger) {
    return makeInteractionEdge(conn.source, conn.target, componentId);
  }
  const outcome = outcomeOfHandle(handle);
  if (outcome && !fromTrigger) {
    return makeOutcomeEdge(conn.source, conn.target, outcome);
  }
  const branch: ScenarioEdgeData["branch"] = fromTrigger
    ? "default"
    : handle === "fail"
      ? "fail"
      : handle === "success"
        ? "success"
        : "default";
  return {
    id: `e-${conn.source}-${conn.target}-${branch}`,
    source: conn.source,
    target: conn.target,
    sourceHandle: handle ?? undefined,
    targetHandle: conn.targetHandle ?? "in",
    type: "smoothstep",
    data: { branch } as ScenarioEdgeData,
    markerEnd: ARROW_MARKER,
    label: branch === "success" ? "✓" : branch === "fail" ? "✗" : undefined,
    className: `scenario-edge scenario-edge-${branch}`,
  };
}

export interface StepFactory {
  defaultStep(id: string): ScenarioStep;
  /** Component library: answers of a step that no longer shows the component are dropped on save. */
  library?: InteractionLibrary;
}

/**
 * Convert the canvas back to `ScenarioStep[]`.
 * `order` is computed via BFS from the trigger along both success and fail
 * edges (so steps reachable earlier get a smaller order — matching the bot's
 * fallback "next step in order" behaviour). Detached nodes are appended by
 * horizontal position so the array stays deterministic.
 * Hanging onSuccess/onFailure references are dropped silently; the server
 * action is responsible for strict rejection of dangling links.
 */
export function nodesEdgesToSteps(
  nodes: Node<ScenarioNodeData>[],
  edges: Edge<ScenarioEdgeData>[],
  factory: StepFactory,
): ScenarioStep[] {
  const stepNodes = nodes.filter((n) => n.data?.kind === "step");
  const byId = new Map<string, Node<ScenarioNodeData>>();
  for (const n of stepNodes) byId.set(n.id, n);

  // Forward adjacency: source → set<target> (covers both branches).
  const forward = new Map<string, Set<string>>();
  for (const e of edges) {
    if (!byId.has(e.source) || !byId.has(e.target)) continue;
    let s = forward.get(e.source);
    if (!s) {
      s = new Set();
      forward.set(e.source, s);
    }
    s.add(e.target);
  }

  // BFS from the trigger along default (entry) edges, then through success/fail edges.
  const visited = new Set<string>();
  const orderedIds: string[] = [];
  const queue: string[] = [];

  // Seed queue with steps directly reachable from the trigger (entry edges), the main trigger
  // first: its entry has to stay the first step in order.
  const seeds = [
    ...edges.filter((e) => e.source === TRIGGER_NODE_ID),
    ...edges.filter((e) => e.source !== TRIGGER_NODE_ID && isTriggerNodeId(e.source)),
  ];
  for (const e of seeds) {
    if (byId.has(e.target) && !visited.has(e.target)) {
      queue.push(e.target);
      visited.add(e.target);
      orderedIds.push(e.target);
    }
  }
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const next = forward.get(cur);
    if (!next) continue;
    // Visit success-target before fail-target for stable ordering.
    const ordered = [...next].sort((a, b) => {
      const aBranch = edges.find((e) => e.source === cur && e.target === a)?.data?.branch ?? "";
      const bBranch = edges.find((e) => e.source === cur && e.target === b)?.data?.branch ?? "";
      const w = (br: string) =>
        br === "success"
          ? 0
          : br === "outcome"
            ? 1
            : br === "fail"
              ? 2
              : br === "interaction"
                ? 3
                : 4;
      return w(aBranch) - w(bBranch);
    });
    for (const t of ordered) {
      if (visited.has(t)) continue;
      visited.add(t);
      orderedIds.push(t);
      queue.push(t);
    }
  }

  // Detached steps (not reachable from trigger): sort by x position, append.
  const detached = stepNodes
    .filter((n) => !visited.has(n.id))
    .sort((a, b) => a.position.x - b.position.x || a.id.localeCompare(b.id))
    .map((n) => n.id);
  orderedIds.push(...detached);

  // Per-step successors from edges (success/fail; default edges ignored).
  const successEdges = new Map<string, string | undefined>();
  const failEdges = new Map<string, string | undefined>();
  const answerEdges = new Map<string, Record<string, string>>();
  const outcomeEdges = new Map<string, Record<string, string>>();
  for (const e of edges) {
    if (!byId.has(e.source) || !byId.has(e.target)) continue;
    if (e.data?.branch === "success") successEdges.set(e.source, e.target);
    else if (e.data?.branch === "fail") failEdges.set(e.source, e.target);
    else if (e.data?.branch === "interaction") {
      const componentId = e.data.componentId ?? componentIdOfHandle(e.sourceHandle);
      if (!componentId) continue;
      answerEdges.set(e.source, { ...answerEdges.get(e.source), [componentId]: e.target });
    } else if (e.data?.branch === "outcome") {
      const outcome = e.data.outcome ?? outcomeOfHandle(e.sourceHandle);
      if (!outcome) continue;
      outcomeEdges.set(e.source, { ...outcomeEdges.get(e.source), [outcome]: e.target });
    }
  }

  return orderedIds.map((id, order) => {
    const node = byId.get(id)!;
    const base = (node.data?.step ?? factory.defaultStep(id)) as ScenarioStep;
    const onSuccess = sanitizeTarget(successEdges.get(id), (t) => byId.has(t));
    const onFailure = sanitizeTarget(failEdges.get(id), (t) => byId.has(t));

    // Only answers to something the step still shows can be continued
    const shown = new Set(
      awaitedComponents(base.action, factory.library ?? {}).map((component) => component.id),
    );
    const answers = Object.fromEntries(
      Object.entries(answerEdges.get(id) ?? {}).filter(
        ([componentId]) => !factory.library || shown.has(componentId),
      ),
    );
    const onInteraction = Object.keys(answers).length > 0 ? answers : undefined;

    // Only outcomes the action still has (a random step with fewer branches drops the rest)
    const outcomes = new Set(actionOutcomes(base.action));
    const branches = Object.fromEntries(
      Object.entries(outcomeEdges.get(id) ?? {}).filter(([outcome]) => outcomes.has(outcome)),
    );
    const onOutcome = Object.keys(branches).length > 0 ? branches : undefined;

    return { ...base, id, order, onSuccess, onFailure, onInteraction, onOutcome };
  });
}

function sanitizeTarget(
  target: string | undefined,
  has: (id: string) => boolean,
): string | undefined {
  if (!target || !has(target)) return undefined;
  return target;
}

/** The action of a newly added step: the fields that cannot be left empty get a usable value. */
export function defaultActionFor(type: ScenarioActionType): ScenarioStep["action"] {
  switch (type) {
    case "wait":
      return { type, waitSeconds: 5 };
    case "random":
      return { type, branches: 2 };
    default:
      return { type } as ScenarioStep["action"];
  }
}

export const ACTION_TYPES: ScenarioActionType[] = [
  "show_modal",
  "send_message",
  "send_embed",
  "reply",
  "send_dm",
  "add_role",
  "remove_role",
  "create_thread",
  "set_variable",
  "edit_message",
  "delete_message",
  "toggle_role",
  "set_nickname",
  "add_reaction",
  "pin_message",
  "wait",
  "random",
];

/** Dictionary keys for each action's label; components translate them with `t(ACTION_LABELS[type])`. */
export const ACTION_LABELS: Record<ScenarioActionType, MessageKey> = {
  show_modal: "builder.actions.labels.show_modal",
  send_message: "builder.actions.labels.send_message",
  send_embed: "builder.actions.labels.send_embed",
  reply: "builder.actions.labels.reply",
  send_dm: "builder.actions.labels.send_dm",
  add_role: "builder.actions.labels.add_role",
  remove_role: "builder.actions.labels.remove_role",
  create_thread: "builder.actions.labels.create_thread",
  set_variable: "builder.actions.labels.set_variable",
  edit_message: "builder.actions.labels.edit_message",
  delete_message: "builder.actions.labels.delete_message",
  toggle_role: "builder.actions.labels.toggle_role",
  set_nickname: "builder.actions.labels.set_nickname",
  add_reaction: "builder.actions.labels.add_reaction",
  pin_message: "builder.actions.labels.pin_message",
  wait: "builder.actions.labels.wait",
  random: "builder.actions.labels.random",
};

/** Long trigger-type names (scenario cards). */
export const TRIGGER_TYPE_LABEL: Record<ScenarioTriggerType, MessageKey> = {
  button: "builder.triggers.types.button",
  select_menu: "builder.triggers.types.select_menu",
  modal_submit: "builder.triggers.types.modal_submit",
};

/** Short trigger-type names (segmented control in the scenario settings). */
export const TRIGGER_TYPE_OPTION_LABEL: Record<ScenarioTriggerType, MessageKey> = {
  button: "builder.triggers.options.button",
  select_menu: "builder.triggers.options.select_menu",
  modal_submit: "builder.triggers.options.modal_submit",
};

export const ACTION_icons: Record<ScenarioActionType, IconName> = {
  show_modal: "actionModal",
  send_message: "actionMessage",
  send_embed: "actionEmbed",
  reply: "actionReply",
  send_dm: "actionDm",
  add_role: "actionRoleAdd",
  remove_role: "actionRoleRemove",
  create_thread: "actionThread",
  set_variable: "actionVar",
  edit_message: "actionEdit",
  delete_message: "actionDelete",
  toggle_role: "actionRoleToggle",
  set_nickname: "actionNickname",
  add_reaction: "actionReaction",
  pin_message: "actionPin",
  wait: "actionWait",
  random: "actionRandom",
};

export function defaultCondition(): ScenarioCondition {
  return { type: "user", operator: "equals", value: "" };
}
