/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { toJS } from "mobx";
import { observer } from "mobx-react";
import type { IWorkItemFilterInstance } from "@plane/shared-state";
import { cn } from "@plane/utils";

export const ISSUE_VIEW_TABS_SLOT_ID = "issue-view-tabs-slot";

type TTab = { key: "all" | "active" | "backlog"; label: string; groups: string[] | null };

const TABS: TTab[] = [
  { key: "all", label: "All issues", groups: null },
  { key: "active", label: "Active", groups: ["unstarted", "started"] },
  { key: "backlog", label: "Backlog", groups: ["backlog"] },
];

const sameGroups = (a: unknown, b: string[]) =>
  Array.isArray(a) && a.length === b.length && b.every((g) => (a as string[]).includes(g));

/**
 * Linear-style view tabs: All issues / Active / Backlog.
 * They only own the "state group is in …" condition; every other filter is left alone.
 */
export const IssueViewTabs = observer(function IssueViewTabs(props: { filter: IWorkItemFilterInstance }) {
  const { filter } = props;
  // findFirstCondition… is a MobX action (untracked); read the expression here so this observer re-renders on change.
  toJS(filter.expression);

  const condition = filter.findFirstConditionByPropertyAndOperator("state_group", "in");
  const value = condition?.value;
  const activeKey = !condition
    ? "all"
    : (TABS.find((tab) => tab.groups && sameGroups(value, tab.groups))?.key ?? null);

  const select = (tab: TTab) => {
    if (tab.groups === null) {
      if (condition) filter.removeCondition(condition.id);
      return;
    }
    if (condition) filter.updateConditionValue(condition.id, tab.groups);
    else filter.addCondition("and", { property: "state_group", operator: "in", value: tab.groups }, false);
  };

  return (
    <div className="flex items-center gap-1" role="tablist" aria-label="Issue views">
      {TABS.map((tab) => (
        <button
          key={tab.key}
          type="button"
          role="tab"
          aria-selected={activeKey === tab.key}
          onClick={() => select(tab)}
          className={cn(
            "h-6 rounded-md border px-2 text-12 font-medium transition-colors",
            activeKey === tab.key
              ? "border-subtle bg-layer-2 text-primary"
              : "border-transparent text-tertiary hover:bg-layer-transparent-hover hover:text-secondary"
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
});

/** Renders the tabs into the slot the issues header leaves for them (the header has no access to the filter). */
export function IssueViewTabsPortal(props: { filter: IWorkItemFilterInstance }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setSlot(document.getElementById(ISSUE_VIEW_TABS_SLOT_ID));
  }, []);
  if (!slot) return null;
  return createPortal(<IssueViewTabs filter={props.filter} />, slot);
}
