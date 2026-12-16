/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useEffect, useRef, useState } from "react";
import { observer } from "mobx-react";
// plane helpers
import { useOutsideClickDetector } from "@plane/hooks";
import { PreferencesIcon } from "@plane/propel/icons";
import { ScrollArea } from "@plane/propel/scrollarea";
// components
import { CustomizeNavigationDialog } from "@/components/navigation/customize-navigation-dialog";
// hooks
import { useAppTheme } from "@/hooks/store/use-app-theme";
import useSize from "@/hooks/use-window-size";
// plane web components
import { WorkspaceEditionBadge } from "@/components/workspace/edition-badge";
import { AppSidebarToggleButton } from "./sidebar-toggle-button";
import { IconButton } from "@plane/propel/icon-button";
import { SearchIcon, SquarePen } from "lucide-react";
import { WorkspaceMenuRoot } from "@/components/workspace/sidebar/workspace-menu-root";
import { UserMenuRoot } from "@/components/workspace/sidebar/user-menu-root";
import { HelpMenuRoot } from "@/components/workspace/sidebar/help-section/root";
import { usePowerK } from "@/hooks/store/use-power-k";
import { useCommandPalette } from "@/hooks/store/use-command-palette";

type TSidebarWrapperProps = {
  title: string;
  children: React.ReactNode;
  quickActions?: React.ReactNode;
};

export const SidebarWrapper = observer(function SidebarWrapper(props: TSidebarWrapperProps) {
  const { title, children, quickActions } = props;
  // state
  const [isCustomizeNavDialogOpen, setIsCustomizeNavDialogOpen] = useState(false);
  // store hooks
  const { toggleSidebar, sidebarCollapsed } = useAppTheme();
  const { togglePowerKModal } = usePowerK();
  const { toggleCreateIssueModal } = useCommandPalette();
  // The projects app gets a Linear-style header: workspace switcher, search, compose
  const isAppSidebar = title === "Projects";
  const windowSize = useSize();
  // refs
  const ref = useRef<HTMLDivElement>(null);

  useOutsideClickDetector(ref, () => {
    if (sidebarCollapsed === false && window.innerWidth < 768) {
      toggleSidebar();
    }
  });

  useEffect(() => {
    if (windowSize[0] < 768 && !sidebarCollapsed) toggleSidebar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [windowSize]);

  return (
    <>
      <CustomizeNavigationDialog isOpen={isCustomizeNavDialogOpen} onClose={() => setIsCustomizeNavDialogOpen(false)} />
      <div ref={ref} className="flex h-full w-full animate-fade-in flex-col">
        {isAppSidebar ? (
          <div className="flex items-center gap-1 px-2 pt-1">
            <div className="flex min-w-0 flex-1">
              <WorkspaceMenuRoot variant="top-navigation" />
            </div>
            <IconButton
              size="base"
              variant="ghost"
              icon={SearchIcon}
              aria-label="Search"
              onClick={() => togglePowerKModal(true)}
            />
            <button
              type="button"
              aria-label="New issue"
              onClick={() => toggleCreateIssueModal(true)}
              className="grid size-7 flex-shrink-0 place-items-center rounded-md border border-subtle bg-layer-2 text-secondary shadow-[0_1px_1px_rgba(0,0,0,0.15)] transition-colors hover:bg-layer-2-hover hover:text-primary"
            >
              <SquarePen className="size-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3 px-3">
            {/* Workspace switcher and settings */}

            <div className="flex items-center justify-between gap-2 px-2">
              <span className="pt-1 text-16 font-medium text-primary">{title}</span>
              <div className="flex items-center gap-2">
                {title === "Projects" && (
                  <IconButton
                    size="base"
                    variant="ghost"
                    icon={PreferencesIcon}
                    onClick={() => setIsCustomizeNavDialogOpen(true)}
                  />
                )}
                <AppSidebarToggleButton />
              </div>
            </div>
            {/* Quick actions */}
            {quickActions}
          </div>
        )}

        <ScrollArea
          orientation="vertical"
          scrollType="hover"
          size="sm"
          rootClassName="size-full overflow-x-hidden overflow-y-auto"
          viewportClassName={`flex flex-col overflow-x-hidden h-full w-full overflow-y-auto pb-0.5 ${isAppSidebar ? "gap-4 px-2 pt-3" : "gap-3 px-3 pt-3"}`}
        >
          {children}
        </ScrollArea>
        {/* Help Section */}
        {isAppSidebar ? (
          <div className="flex h-11 items-center justify-between px-3">
            <HelpMenuRoot />
            <div className="flex size-7 items-center justify-center rounded-md hover:bg-layer-transparent-hover">
              <UserMenuRoot />
            </div>
          </div>
        ) : (
          <div className="flex h-12 items-center justify-between border-t border-subtle bg-surface-1 p-3">
            <WorkspaceEditionBadge />
          </div>
        )}
      </div>
    </>
  );
});
