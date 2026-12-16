/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useState } from "react";
import { observer } from "mobx-react";
import { useParams } from "next/navigation";
import { X } from "lucide-react";
import { TOAST_TYPE, setToast } from "@plane/propel/toast";
import type { TIssue, TIssuePriorities } from "@plane/types";
import { cn } from "@plane/utils";
// components
import { MemberDropdown } from "@/components/dropdowns/member/dropdown";
import { PriorityDropdown } from "@/components/dropdowns/priority";
import { StateDropdown } from "@/components/dropdowns/state/dropdown";
// hooks
import { useMultipleSelectStore } from "@/hooks/store/use-multiple-select-store";
import type { TSelectionHelper } from "@/hooks/use-multiple-select";

type Props = {
  className?: string;
  selectionHelpers: TSelectionHelper;
  updateIssue?: ((projectId: string | null, issueId: string, data: Partial<TIssue>) => Promise<void>) | undefined;
};

/**
 * Linear-style floating action bar for the rows selected with x / checkbox / shift-click.
 * Applies one change to every selected issue, then keeps the selection so you can chain edits.
 */
export const IssueBulkOperationsRoot = observer(function IssueBulkOperationsRoot(props: Props) {
  const { className, selectionHelpers, updateIssue } = props;
  const { projectId } = useParams();
  const { isSelectionActive, selectedEntityIds } = useMultipleSelectStore();
  const [isUpdating, setIsUpdating] = useState(false);

  if (!isSelectionActive || selectionHelpers.isSelectionDisabled) return null;

  const count = selectedEntityIds.length;
  const project = projectId?.toString() ?? null;

  const applyToAll = async (data: Partial<TIssue>) => {
    if (!updateIssue || !project) return;
    setIsUpdating(true);
    const results = await Promise.allSettled(selectedEntityIds.map((id) => updateIssue(project, id, data)));
    setIsUpdating(false);
    const failed = results.filter((r) => r.status === "rejected").length;
    setToast(
      failed
        ? { type: TOAST_TYPE.ERROR, title: "Some updates failed", message: `${failed} of ${count} issues not updated` }
        : { type: TOAST_TYPE.SUCCESS, title: `Updated ${count} issue${count === 1 ? "" : "s"}` }
    );
  };

  const canEdit = !!updateIssue && !!project;

  return (
    <div className={cn("pointer-events-none sticky bottom-4 z-[2] flex justify-center px-3.5", className)}>
      <div
        className={cn(
          "pointer-events-auto flex h-10 items-center gap-1 rounded-lg border border-subtle bg-layer-2 px-1.5 text-13 shadow-[0_8px_24px_rgba(0,0,0,0.35)]",
          { "opacity-70": isUpdating }
        )}
      >
        <div className="flex items-center gap-1 rounded-md border border-dashed border-strong px-2 py-0.5 text-secondary">
          <span className="tabular-nums">{count}</span> selected
          <button
            type="button"
            aria-label="Clear selection"
            onClick={() => selectionHelpers.handleClearSelection()}
            className="ml-1 grid size-4 place-items-center rounded-sm text-tertiary hover:text-primary"
          >
            <X className="size-3" />
          </button>
        </div>
        {canEdit && (
          <>
            <div className="mx-1 h-5 w-px bg-layer-3" />
            <div className="h-7">
              <StateDropdown
                value={null}
                projectId={project ?? undefined}
                onChange={(stateId) => applyToAll({ state_id: stateId })}
                buttonVariant="transparent-with-text"
                placeholder="Status"
                disabled={isUpdating}
                showDefaultState={false}
              />
            </div>
            <div className="h-7">
              <PriorityDropdown
                value={null}
                onChange={(priority: TIssuePriorities) => applyToAll({ priority })}
                buttonVariant="transparent-with-text"
                placeholder="Priority"
                disabled={isUpdating}
              />
            </div>
            <div className="h-7">
              <MemberDropdown
                projectId={project ?? undefined}
                value={null}
                multiple={false}
                onChange={(memberId) => applyToAll({ assignee_ids: memberId ? [memberId] : [] })}
                buttonVariant="transparent-with-text"
                placeholder="Assignee"
                disabled={isUpdating}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
});
