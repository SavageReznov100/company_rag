"use client";

import {
  IconDots,
  IconFiles,
  IconLogout,
  IconMessage,
  IconPencil,
  IconPlus,
  IconSettings,
  IconTrash,
} from "@tabler/icons-react";
import { useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import type { Thread } from "./conversation";
import { GROUP_LABELS, GROUP_ORDER } from "./time";

export type View = "chat" | "documents";

const item = "h-8 gap-2.5 rounded-md px-2.5 text-[13px]";

type User = {
  name: string;
  email: string;
  initials: string;
};

type Props = {
  user: User;
  threads: Thread[];
  activeId: string | null;
  view: View;
  onViewChange: (view: View) => void;
  onSelect: (id: string) => void;
  onNew: () => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  onSignOut: () => void;
  onOpenSettings: () => void;
};

export function ChatSidebar({
  user,
  threads,
  activeId,
  view,
  onViewChange,
  onSelect,
  onNew,
  onRename,
  onDelete,
  onSignOut,
  onOpenSettings,
}: Props) {
  const [renameId, setRenameId] = useState<string | null>(null);
  const [name, setName] = useState("");

  const commitRename = () => {
    if (renameId && name.trim()) onRename(renameId, name.trim());
    setRenameId(null);
  };

  return (
    <Sidebar className="border-sidebar-border" collapsible="offcanvas">
      <SidebarHeader className="gap-2 px-3 pt-3 pb-1">
        <Button className="h-8.5 rounded-lg text-[13px]" onClick={onNew}>
          <IconPlus className="size-3.5" stroke={2.2} />
          New chat
        </Button>
        <SidebarMenu className="gap-0.5 pt-1">
          <SidebarMenuItem>
            <SidebarMenuButton
              className="h-7.5 gap-2 px-2 text-[13px] data-active:bg-sidebar-accent data-active:font-medium data-active:[&_svg]:text-primary hover:bg-sidebar-accent/60"
              isActive={view === "chat"}
              onClick={() => onViewChange("chat")}
            >
              <IconMessage className="size-4" stroke={1.8} />
              Chat
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="h-7.5 gap-2 px-2 text-[13px] data-active:bg-sidebar-accent data-active:font-medium data-active:[&_svg]:text-primary hover:bg-sidebar-accent/60"
              isActive={view === "documents"}
              onClick={() => onViewChange("documents")}
            >
              <IconFiles className="size-4" stroke={1.8} />
              Documents
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="gap-0 px-3 pt-2">
        {threads.length === 0 && (
          <p className="px-2 py-3 text-[13px] text-muted-foreground">
            No conversations yet.
          </p>
        )}
        {GROUP_ORDER.map((group) => {
          const items = threads.filter((t) => t.group === group);
          if (items.length === 0) return null;
          return (
            <SidebarGroup className="p-0 pb-2" key={group}>
              <SidebarGroupLabel className="h-5 px-2 font-semibold text-[10px] text-muted-foreground/80 uppercase tracking-[0.08em]">
                {GROUP_LABELS[group]}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-0.5">
                  {items.map((t) => (
                    <SidebarMenuItem key={t.id}>
                      {renameId === t.id ? (
                        <input
                          aria-label="Thread name"
                          autoFocus
                          className="h-7 w-full rounded-md border border-primary bg-card px-2 text-[13px] outline-none ring-3 ring-primary/20"
                          onBlur={commitRename}
                          onChange={(event) => setName(event.target.value)}
                          onFocus={(event) => event.target.select()}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") commitRename();
                            if (event.key === "Escape") setRenameId(null);
                          }}
                          value={name}
                        />
                      ) : (
                        <>
                          <SidebarMenuButton
                            className="h-7 px-2 text-[13px] data-active:bg-sidebar-accent data-active:font-medium data-active:[&_svg]:text-primary hover:bg-sidebar-accent/60"
                            isActive={view === "chat" && t.id === activeId}
                            onClick={() => onSelect(t.id)}
                          >
                            <span className="truncate">{t.title}</span>
                          </SidebarMenuButton>
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={
                                <SidebarMenuAction
                                  aria-label="Thread actions"
                                  className="top-1! text-muted-foreground"
                                  showOnHover
                                />
                              }
                            >
                              <IconDots className="size-3.5" />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                              align="start"
                              className="w-48 rounded-xl p-1.5"
                              finalFocus={false}
                              side="bottom"
                              sideOffset={6}
                            >
                              <DropdownMenuGroup className="flex flex-col gap-0.5">
                                <DropdownMenuItem
                                  className={item}
                                  onClick={() => {
                                    setRenameId(t.id);
                                    setName(t.title);
                                  }}
                                >
                                  <IconPencil stroke={1.8} />
                                  Rename
                                </DropdownMenuItem>
                              </DropdownMenuGroup>
                              <DropdownMenuSeparator className="my-1" />
                              <DropdownMenuItem
                                className={item}
                                onClick={() => onDelete(t.id)}
                                variant="destructive"
                              >
                                <IconTrash stroke={1.8} />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </>
                      )}
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          );
        })}
      </SidebarContent>

      <SidebarFooter className="border-sidebar-border border-t p-0">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                className="flex h-14 w-full items-center gap-2.5 px-3 text-left outline-none transition-colors hover:bg-sidebar-accent/60 focus-visible:bg-sidebar-accent/60 aria-expanded:bg-sidebar-accent/60"
                type="button"
              />
            }
          >
            <Avatar className="size-7.5 rounded-lg">
              <AvatarFallback className="rounded-lg bg-primary/12 font-medium text-primary">{user.initials}</AvatarFallback>
            </Avatar>
            <span className="flex min-w-0 grow flex-col gap-px">
              <span className="truncate font-medium text-[13px]">{user.name}</span>
              <span className="truncate text-[11px] text-muted-foreground">
                {user.email}
              </span>
            </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="center"
            className="w-[calc(var(--anchor-width)-1rem)] rounded-xl p-1.5"
            side="top"
            sideOffset={8}
          >
            <div className="flex items-center gap-2.5 px-2 pt-1.5 pb-2.5">
              <Avatar className="size-8 rounded-lg">
                <AvatarFallback className="rounded-lg bg-primary/12 font-medium text-primary">{user.initials}</AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-col gap-px">
                <span className="font-medium text-[13px]">{user.name}</span>
                <span className="text-[11px] text-muted-foreground">
                  {user.email}
                </span>
              </div>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem className={item} onClick={onOpenSettings}>
              <IconSettings stroke={1.8} />
              Settings
            </DropdownMenuItem>
            <DropdownMenuItem className={item} onClick={onSignOut}>
              <IconLogout stroke={1.8} />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
