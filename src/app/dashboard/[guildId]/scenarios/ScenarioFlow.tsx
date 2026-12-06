"use client";

import {
  Background,
  BackgroundVariant,
  type Edge,
  type EdgeChange,
  Handle,
  type Node,
  type NodeChange,
  type NodeProps,
  type NodeTypes,
  type OnNodesDelete,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  applyEdgeChanges,
  applyNodeChanges,
  useReactFlow,
  useUpdateNodeInternals,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { DashIcon } from "@/components/dashboard/DashIcon";
import { useT } from "@/i18n/client";
import type { Translator } from "@/i18n/translate";
import type { ScenarioCustom, ScenarioStep, ScenarioTriggerType } from "@/lib/db/types";
import type { GuildChannelOption } from "@/lib/discord/channels-api";
import type { DiscordRole } from "@/lib/discord/role-style";
import { Button, Column, IconButton, Row, Text } from "@once-ui-system/core";
import type React from "react";
import { LuLayoutTemplate } from "react-icons/lu";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  ACTION_LABELS,
  ACTION_icons,
  type ScenarioEdgeData,
  type ScenarioNodeData,
  TRIGGER_TYPE_LABEL,
  canvasEdge,
} from "./scenarioGraph";
import {
  actionOutcomes,
  awaitedComponents,
  interactionHandleId,
  outcomeHandleId,
} from "./scenarioInteractions";
import { LAYOUT_CAPABLE_ACTIONS } from "./scenarioValidation";
import type { ComponentsLibrary } from "./scenariosTypes";

export type ScenarioNode = Node<ScenarioNodeData>;
export type ScenarioEdge = Edge<ScenarioEdgeData>;

const ADD_STEP_TYPES: ScenarioStep["action"]["type"][] = [
  "reply",
  "send_message",
  "send_embed",
  "show_modal",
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

export interface ScenarioFlowProps {
  guildId: string;
  nodes: ScenarioNode[];
  edges: ScenarioEdge[];
  selectedNodeId: string | null;
  setNodes: React.Dispatch<React.SetStateAction<ScenarioNode[]>>;
  setEdges: React.Dispatch<React.SetStateAction<ScenarioEdge[]>>;
  onCanvasChange: (nodes: ScenarioNode[], edges: ScenarioEdge[]) => void;
  onSelectNode: (id: string | null) => void;
  onRemoveStep: (id: string) => void;
  onAddStep: (actionType: ScenarioStep["action"]["type"]) => void;
  /** Scenario name/description/trigger/restrictions/variables form, rendered as a
   * collapsible overlay inside the canvas instead of a fixed sidebar column. */
  /** Scenario settings shown in an overlay on the canvas; leave out when they live elsewhere. */
  settingsPanel?: React.ReactNode;
  library: ComponentsLibrary;
  roles: DiscordRole[];
  channels: GuildChannelOption[];
  /** The main and the extra triggers, shown on the trigger nodes. */
  triggers?: Pick<ScenarioCustom, "trigger" | "extraTriggers">;
}

interface ScenarioFlowLibraryContextValue {
  library: ComponentsLibrary;
  roles: DiscordRole[];
  channels: GuildChannelOption[];
  triggers?: Pick<ScenarioCustom, "trigger" | "extraTriggers">;
}

const ScenarioFlowLibraryContext = createContext<ScenarioFlowLibraryContextValue | null>(null);

const nodeTypes = {
  scenarioTrigger: TriggerNode,
  scenarioStep: StepNode,
} satisfies NodeTypes;

export function ScenarioFlow({
  nodes,
  edges,
  selectedNodeId,
  setNodes,
  setEdges,
  onCanvasChange,
  onSelectNode,
  onRemoveStep,
  onAddStep,
  settingsPanel,
  library,
  roles,
  channels,
  triggers,
}: ScenarioFlowProps) {
  // Make `selected` authoritative on the node objects passed to React Flow so
  // the highlight stays in sync with our editor state (selection can otherwise
  // drift between RF's internal store and ours when nodes are recreated).
  const decoratedNodes = useMemo<ScenarioNode[]>(
    () =>
      nodes.map((n) => ({
        ...n,
        selected: n.id === selectedNodeId,
      })),
    [nodes, selectedNodeId],
  );

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      setNodes((prev) => {
        const next = applyNodeChanges(changes, prev) as ScenarioNode[];
        onCanvasChange(next, edges);
        return next;
      });
    },
    [setNodes, edges, onCanvasChange],
  );
  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      setEdges((prev) => {
        const next = applyEdgeChanges(changes, prev) as ScenarioEdge[];
        onCanvasChange(nodes, next);
        return next;
      });
    },
    [setEdges, nodes, onCanvasChange],
  );

  const onConnect = useCallback(
    (conn: {
      source: string;
      target: string;
      sourceHandle: string | null;
      targetHandle: string | null;
    }) => {
      const edge = canvasEdge(conn) as ScenarioEdge;
      setEdges((prev) => {
        // Replace any existing edge with the same source+branch+sourceHandle so a step
        // only has one success- and one fail-edge out.
        const next = prev.filter(
          (e) =>
            !(
              e.source === edge.source &&
              e.data?.branch === edge.data?.branch &&
              e.sourceHandle === edge.sourceHandle
            ),
        );
        // Disallow duplicate edges to the same target on the same branch.
        if (
          !next.some(
            (e) =>
              e.source === edge.source &&
              e.target === edge.target &&
              e.data?.branch === edge.data?.branch &&
              e.sourceHandle === edge.sourceHandle,
          )
        ) {
          next.push(edge);
        }
        onCanvasChange(nodes, next);
        return next;
      });
    },
    [setEdges, nodes, onCanvasChange],
  );

  const onPaneClick = useCallback(() => onSelectNode(null), [onSelectNode]);

  const onNodesDelete: OnNodesDelete<ScenarioNode> = useCallback(
    (deleted) => {
      for (const n of deleted) {
        if (n.data?.kind === "step") onRemoveStep(n.id);
      }
    },
    [onRemoveStep],
  );

  const contextValue = useMemo<ScenarioFlowLibraryContextValue>(
    () => ({ library, roles, channels, triggers }),
    [library, roles, channels, triggers],
  );

  return (
    <Column fill>
      <ScenarioFlowLibraryContext.Provider value={contextValue}>
        <ReactFlowProvider>
          <ReactFlow
            nodes={decoratedNodes}
            edges={edges}
            nodeTypes={nodeTypes as NodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect as any}
            onNodeClick={(_evt: React.MouseEvent, node: ScenarioNode) => onSelectNode(node.id)}
            onPaneClick={onPaneClick}
            onNodesDelete={onNodesDelete}
            fitView
            deleteKeyCode={["Backspace", "Delete"]}
            proOptions={{ hideAttribution: true }}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={16}
              size={1}
              style={{ opacity: 0.5 }}
            />
            <AddStepPanel onAddStep={onAddStep}>{settingsPanel}</AddStepPanel>
            <CanvasControls />
          </ReactFlow>
        </ReactFlowProvider>
      </ScenarioFlowLibraryContext.Provider>
    </Column>
  );
}

function AddStepPanel({
  onAddStep,
  children,
}: {
  onAddStep: (actionType: ScenarioStep["action"]["type"]) => void;
  children?: React.ReactNode;
}) {
  const t = useT();
  const [open, setOpen] = useState<"settings" | "steps" | null>(null);
  return (
    <Panel position="top-left">
      <Column
        gap="8"
        padding="8"
        radius="l"
        background="surface"
        border="neutral-medium"
        className="nodrag nopan"
        style={{ boxShadow: "0 6px 16px rgba(0,0,0,0.25)", maxWidth: 334 }}
      >
        <Row gap="16">
          {children ? (
            <Button
              size="s"
              variant={open === "settings" ? "primary" : "tertiary"}
              prefixIcon="gear"
              suffixIcon={open === "settings" ? "chevronUp" : "chevronDown"}
              onClick={() => setOpen((v) => (v === "settings" ? null : "settings"))}
            >
              {t("builder.flow.scenarioSettings")}
            </Button>
          ) : null}
          <Button
            size="s"
            variant={open === "steps" ? "primary" : "tertiary"}
            prefixIcon="plus"
            suffixIcon={open === "steps" ? "chevronUp" : "chevronDown"}
            onClick={() => setOpen((v) => (v === "steps" ? null : "steps"))}
          >
            {t("builder.flow.addStep")}
          </Button>
        </Row>
        {open === "steps" && (
          <Row gap="8" wrap>
            {ADD_STEP_TYPES.map((type) => (
              <Button
                key={type}
                size="s"
                variant="secondary"
                prefixIcon={ACTION_icons[type]}
                onClick={() => {
                  onAddStep(type);
                  setOpen(null);
                }}
              >
                {t(ACTION_LABELS[type])}
              </Button>
            ))}
          </Row>
        )}
        {open === "settings" && (
          <Column className="nowheel" overflowY="auto" style={{ maxHeight: 600 }}>
            {children}
          </Column>
        )}
      </Column>
    </Panel>
  );
}

/** Replaces xyflow's built-in `<Controls>`, whose default styling conflicts with
 * Once UI's global button reset and renders as a blank box — this is a small
 * Once-UI-native zoom/fit panel instead. */
function CanvasControls() {
  const t = useT();
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  return (
    <Panel position="bottom-left">
      <Row
        gap="4"
        padding="4"
        radius="m"
        background="surface"
        border="neutral-weak"
        className="nodrag nopan"
        style={{ boxShadow: "0 6px 16px rgba(0,0,0,0.25)" }}
      >
        <IconButton
          icon="plus"
          variant="ghost"
          size="s"
          tooltip={t("builder.flow.zoomIn")}
          onClick={() => zoomIn()}
        />
        <IconButton
          icon="minus"
          variant="ghost"
          size="s"
          tooltip={t("builder.flow.zoomOut")}
          onClick={() => zoomOut()}
        />
        <IconButton
          icon="maximize"
          variant="ghost"
          size="s"
          tooltip={t("builder.flow.fitView")}
          onClick={() => fitView()}
        />
      </Row>
    </Panel>
  );
}

/** Name of the component a trigger listens to, or null when none is chosen / it is gone. */
function triggerComponentName(
  type: ScenarioTriggerType,
  componentId: string,
  library: ComponentsLibrary,
  t: Translator,
): string | null {
  if (!componentId) return null;
  if (type === "button") {
    const button = library.buttons.find((b) => b.id === componentId);
    return button ? button.name || button.label : null;
  }
  if (type === "select_menu") {
    const menu = library.selectMenus.find((m) => m.id === componentId);
    return menu ? menu.name || menu.placeholder || t("builder.fallback.menu") : null;
  }
  const modal = library.modals.find((m) => m.id === componentId);
  return modal ? modal.title || t("builder.fallback.modal") : null;
}

function TriggerNode({ data }: NodeProps<ScenarioNode>) {
  const t = useT();
  const ctx = useContext(ScenarioFlowLibraryContext);
  const triggerId = (data as ScenarioNodeData | undefined)?.triggerId;
  const extraIndex = triggerId
    ? (ctx?.triggers?.extraTriggers ?? []).findIndex((x) => x.id === triggerId)
    : -1;
  const trigger = triggerId
    ? ctx?.triggers?.extraTriggers?.[extraIndex]
    : (ctx?.triggers?.trigger ?? undefined);

  const title = triggerId
    ? t("builder.flow.extraTrigger", { n: extraIndex + 2 })
    : trigger
      ? t("builder.flow.trigger")
      : t("builder.flow.entryNoTrigger");
  const component =
    trigger && ctx ? triggerComponentName(trigger.type, trigger.componentId, ctx.library, t) : null;

  return (
    <Row
      gap="8"
      vertical="center"
      padding="8"
      radius="m"
      background="surface"
      border={triggerId ? "brand-medium" : "neutral-medium"}
      style={{
        minWidth: 160,
        maxWidth: 240,
        boxShadow: "0 6px 16px rgba(0,0,0,0.25)",
        overflow: "visible",
      }}
    >
      <DashIcon name="trigger" size="s" style={{ flexShrink: 0 }} />
      <Column gap="4" style={{ minWidth: 0 }}>
        <Text textVariant="label-strong-s">{title}</Text>
        {trigger && (
          <Text
            textVariant="body-default-s"
            onBackground={component ? "neutral-weak" : "warning-medium"}
            style={{ wordBreak: "break-word" }}
          >
            {t(TRIGGER_TYPE_LABEL[trigger.type])}: {component ?? t("builder.flow.triggerNotSet")}
          </Text>
        )}
      </Column>
      <Handle type="source" position={Position.Right} id="success" />
    </Row>
  );
}

/** One-line summary of what a step actually targets, so it's visible on the canvas without opening the side panel. */
function describeStepTarget(
  step: ScenarioStep | undefined,
  ctx: ScenarioFlowLibraryContextValue | null,
  t: Translator,
): string | null {
  if (!step || !ctx) return null;
  const action = step.action;
  switch (action.type) {
    case "add_role":
    case "remove_role":
    case "toggle_role": {
      const role = ctx.roles.find((r) => r.id === action.roleId);
      return role ? role.name : null;
    }
    case "set_nickname":
      return action.nickname || null;
    case "add_reaction":
      return action.emoji || null;
    case "pin_message":
      return action.unpin ? t("builder.flow.unpin") : t("builder.flow.pin");
    case "wait":
      return action.waitSeconds ? t("builder.flow.waitFor", { seconds: action.waitSeconds }) : null;
    case "random":
      return t("builder.flow.randomBranches", { count: actionOutcomes(action).length });
    case "send_message":
    case "send_embed":
    case "edit_message":
    case "create_thread": {
      const channel = ctx.channels.find((c) => c.id === action.channelId);
      return channel ? `#${channel.name}` : t("builder.flow.sameChannel");
    }
    case "show_modal": {
      const modal = ctx.library.modals.find((m) => m.id === action.modalId);
      return modal ? modal.title : null;
    }
    case "send_dm": {
      // A layout replaces the DM's content and embed, so only the layout line says what is sent.
      if (action.layoutId != null) return t("builder.flow.dm");
      const embed = ctx.library.embed.find((e) => e.id === action.dmEmbedId);
      return embed
        ? t("builder.flow.dmWithEmbed", {
            name: embed.name || embed.title || t("builder.fallback.embed"),
          })
        : t("builder.flow.dm");
    }
    case "set_variable":
      return action.variableName || null;
    default:
      return null;
  }
}

/** The layout a message step sends, if it sends one. `warn` flags a missing or unpicked layout. */
function describeStepLayout(
  step: ScenarioStep | undefined,
  ctx: ScenarioFlowLibraryContextValue | null,
  t: Translator,
): { label: string; warn: boolean } | null {
  const action = step?.action;
  if (!action || !ctx || action.layoutId == null || !LAYOUT_CAPABLE_ACTIONS.has(action.type)) {
    return null;
  }
  if (!action.layoutId) return { label: t("builder.flow.layoutNone"), warn: true };
  const layout = ctx.library.layouts.find((l) => l.id === action.layoutId);
  return layout
    ? { label: t("builder.flow.layoutNamed", { name: layout.name }), warn: false }
    : { label: t("builder.flow.layoutGone"), warn: true };
}

const ANSWER_HANDLE_COLOR = "#4c8dff";

const OUTCOME_HANDLE_COLOR = "#d99a2b";

function outcomeLabel(outcome: string, t: Translator): string {
  if (outcome === "added") return t("builder.flow.outcomeAdded");
  if (outcome === "removed") return t("builder.flow.outcomeRemoved");
  return t("builder.flow.outcomeRandom", { n: outcome });
}

const ANSWER_LABELS = {
  modal: "builder.flow.answerModal",
  button: "builder.flow.answerButton",
  select: "builder.flow.answerSelect",
} as const;

function StepNode({ id, data, selected }: NodeProps<ScenarioNode>) {
  const t = useT();
  const step = (data ?? {}).step as ScenarioStep | undefined;
  const actionType = step?.action?.type;
  const hasConditions = (step?.conditions?.length ?? 0) > 0;
  const label = actionType ? t(ACTION_LABELS[actionType]) : t("builder.flow.step");
  const libraryContext = useContext(ScenarioFlowLibraryContext);
  const target = describeStepTarget(step, libraryContext, t);
  const layoutLine = describeStepLayout(step, libraryContext, t);

  // One outgoing handle per modal / button / select menu the step shows: what comes after the
  // user's answer is wired from there, not from a separate scenario.
  const answers = useMemo(
    () => (libraryContext ? awaitedComponents(step?.action, libraryContext.library) : []),
    [step?.action, libraryContext],
  );
  // One outgoing handle per outcome of a branching action (role given / taken, random branch)
  const outcomes = useMemo(() => actionOutcomes(step?.action), [step?.action]);
  const updateNodeInternals = useUpdateNodeInternals();
  const answerKey = [...answers.map((a) => a.id), ...outcomes.map((o) => `out:${o}`)].join("|");
  // biome-ignore lint/correctness/useExhaustiveDependencies: answerKey stands for the handle set
  useEffect(() => {
    updateNodeInternals(id);
  }, [id, answerKey, updateNodeInternals]);

  return (
    <Row
      gap="8"
      padding="8"
      radius="m"
      background="surface"
      border={selected ? "brand-medium" : "neutral-medium"}
      style={{
        minWidth: 190,
        maxWidth: 240,
        boxShadow: "0 6px 16px rgba(0,0,0,0.25)",
        overflow: "visible",
      }}
    >
      <Handle type="target" position={Position.Left} id="in" style={{ top: "50%" }} />

      {actionType && (
        <DashIcon name={ACTION_icons[actionType]} size="s" style={{ flexShrink: 0 }} />
      )}

      <Column gap="4" style={{ minWidth: 0, flex: 1 }}>
        <Text textVariant="label-strong-s">{label}</Text>
        {step?.name && (
          <Text
            textVariant="body-default-s"
            onBackground="neutral-weak"
            style={{ wordBreak: "break-word" }}
          >
            {step.name}
          </Text>
        )}
        {target && (
          <Text
            textVariant="body-default-s"
            onBackground="neutral-weak"
            style={{ wordBreak: "break-word", fontStyle: "italic" }}
          >
            → {target}
          </Text>
        )}
        {layoutLine && (
          <Row
            gap="4"
            vertical="center"
            onBackground={layoutLine.warn ? "warning-medium" : "brand-medium"}
          >
            <LuLayoutTemplate size={13} aria-hidden style={{ flexShrink: 0 }} />
            <Text textVariant="label-default-s" style={{ wordBreak: "break-word" }}>
              {layoutLine.label}
            </Text>
          </Row>
        )}
        {hasConditions && (
          <Text textVariant="label-default-s" onBackground="warning-medium">
            ⚡ {t("builder.flow.conditionsCount", { count: step?.conditions?.length ?? 0 })}
          </Text>
        )}
        {answers.map((answer) => (
          <div
            key={answer.id}
            style={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              minHeight: 20,
              marginTop: 2,
              paddingTop: 4,
              borderTop: "1px dashed var(--neutral-border-medium)",
            }}
          >
            <Text
              textVariant="label-default-s"
              style={{ color: ANSWER_HANDLE_COLOR, wordBreak: "break-word" }}
            >
              ↩{" "}
              {t(ANSWER_LABELS[answer.kind], {
                name: answer.label || t("builder.flow.answerUnnamed"),
              })}
            </Text>
            <Handle
              type="source"
              position={Position.Right}
              id={interactionHandleId(answer.id)}
              style={{ right: -9, top: "60%", background: ANSWER_HANDLE_COLOR }}
            />
          </div>
        ))}
        {outcomes.map((outcome) => (
          <div
            key={outcome}
            style={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              minHeight: 20,
              marginTop: 2,
              paddingTop: 4,
              borderTop: "1px dashed var(--neutral-border-medium)",
            }}
          >
            <Text textVariant="label-default-s" style={{ color: OUTCOME_HANDLE_COLOR }}>
              ⑂ {outcomeLabel(outcome, t)}
            </Text>
            <Handle
              type="source"
              position={Position.Right}
              id={outcomeHandleId(outcome)}
              style={{ right: -9, top: "60%", background: OUTCOME_HANDLE_COLOR }}
            />
          </div>
        ))}
      </Column>

      <Handle
        type="source"
        position={Position.Right}
        id="success"
        style={{ top: "35%", background: "#5ac86b" }}
      />
      <Handle
        type="source"
        position={Position.Right}
        id="fail"
        style={{ top: "65%", background: "#da373c" }}
      />
    </Row>
  );
}
