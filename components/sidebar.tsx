"use client"

import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Database,
  GitBranch,
  Play,
  FileText,
  Settings,
  TestTube2,
  FolderKanban,
  Sparkles,
  Brain,
} from "lucide-react"
import { useTranslations } from "next-intl"
import { Logo } from "@/components/Logo"
import { cn } from "@/lib/utils"
import { useTabs } from "@/contexts/tabs-context"

interface SidebarProps {
  isCollapsed?: boolean
}

export function Sidebar({ isCollapsed = false }: SidebarProps) {
  const pathname = usePathname()
  const t = useTranslations('sidebar')
  const nav = useTranslations('nav')
  const { addTab } = useTabs()
  
  const routes = [
    {
      labelKey: "dashboard",
      icon: LayoutDashboard,
      href: "/dashboard",
      color: "text-sky-500",
      hoverColor: "group-hover:text-sky-500",
      activeBg: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
      indicatorBg: "bg-sky-500",
    },
    {
      labelKey: "apiCapture",
      icon: TestTube2,
      href: "/api-capture",
      color: "text-emerald-500",
      hoverColor: "group-hover:text-emerald-500",
      activeBg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      indicatorBg: "bg-emerald-500",
    },
    {
      labelKey: "apiRepository",
      icon: Database,
      href: "/api-repository",
      color: "text-violet-500",
      hoverColor: "group-hover:text-violet-500",
      activeBg: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
      indicatorBg: "bg-violet-500",
    },
    {
      labelKey: "testOrchestration",
      icon: GitBranch,
      href: "/test-orchestration",
      color: "text-pink-500",
      hoverColor: "group-hover:text-pink-500",
      activeBg: "bg-pink-500/10 text-pink-600 dark:text-pink-400",
      indicatorBg: "bg-pink-500",
    },
    {
      labelKey: "aiGenerate",
      icon: Sparkles,
      href: "/ai-generate",
      color: "text-purple-500",
      hoverColor: "group-hover:text-purple-500",
      activeBg: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
      indicatorBg: "bg-purple-500",
    },
    {
      labelKey: "aiCapabilities",
      icon: Brain,
      href: "/ai-capabilities",
      color: "text-indigo-500",
      hoverColor: "group-hover:text-indigo-500",
      activeBg: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
      indicatorBg: "bg-indigo-500",
    },
    {
      labelKey: "testSuites",
      icon: FolderKanban,
      href: "/test-suites",
      color: "text-orange-500",
      hoverColor: "group-hover:text-orange-500",
      activeBg: "bg-orange-500/10 text-orange-600 dark:text-orange-400",
      indicatorBg: "bg-orange-500",
    },
    {
      labelKey: "execution",
      icon: Play,
      href: "/execution",
      color: "text-blue-500",
      hoverColor: "group-hover:text-blue-500",
      activeBg: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
      indicatorBg: "bg-blue-500",
    },
    {
      labelKey: "settings",
      icon: Settings,
      href: "/settings",
      color: "text-zinc-500",
      hoverColor: "group-hover:text-zinc-500",
      activeBg: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400",
      indicatorBg: "bg-zinc-500",
    },
  ]

  const handleMenuClick = (e: React.MouseEvent, route: typeof routes[0]) => {
    e.preventDefault()
    addTab({
      path: route.href,
      title: t(route.labelKey as any),
      labelKey: route.labelKey,
      closable: true,
      pinned: false,
    })
  }

  return (
    <div className="space-y-4 py-4 flex flex-col h-full bg-card/60 backdrop-blur-sm border-r border-border/40">
      <div className="px-3 py-2 flex-1">
        <a
          href="/dashboard"
          onClick={(e) => {
            e.preventDefault()
            addTab({
              path: "/dashboard",
              title: t("dashboard"),
              labelKey: "dashboard",
              closable: true,
              pinned: false,
            })
          }}
          className={cn(
            "flex items-center group transition-all mb-14 cursor-pointer",
            isCollapsed ? "justify-center px-0" : "pl-3"
          )}
          title={isCollapsed ? nav('platformTitle') : undefined}
        >
          <Logo size="md" variant={isCollapsed ? "icon" : "full"} animated={true} />
        </a>
        <div className="space-y-1">
          {routes.map((route) => {
            const isActive = pathname === route.href;
            return (
              <a
                key={route.href}
                href={route.href}
                onClick={(e) => handleMenuClick(e, route)}
                className={cn(
                  "text-[15px] group flex p-3 w-full font-medium cursor-pointer rounded-lg transition-all duration-200 relative",
                  isCollapsed ? "justify-center" : "justify-start",
                  isActive
                    ? route.activeBg
                    : "text-muted-foreground hover:bg-accent/50 hover:text-accent-foreground"
                )}
                title={isCollapsed ? t(route.labelKey as any) : undefined}
              >
                {/* 左侧高亮条 */}
                {isActive && (
                  <div className={cn("absolute left-0 top-0 bottom-0 w-[3px] rounded-r-full transition-all duration-200", route.indicatorBg)} />
                )}
                <div className={cn(
                  "flex items-center flex-1",
                  isCollapsed ? "justify-center" : ""
                )}>
                  <route.icon 
                    className={cn(
                      "h-5 w-5 transition-all duration-200 flex-shrink-0",
                      isCollapsed ? "" : "mr-3",
                      isActive 
                        ? route.color 
                        : cn("text-muted-foreground opacity-60 group-hover:opacity-100 group-hover:scale-105", route.hoverColor)
                    )} 
                  />
                  {!isCollapsed && (
                    <span className="transition-colors duration-200">{t(route.labelKey as any)}</span>
                  )}
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </div>
  )
}

