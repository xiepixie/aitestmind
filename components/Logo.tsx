"use client"

import { cn } from "@/lib/utils"

interface LogoProps {
  size?: "sm" | "md" | "lg" | "xl"
  variant?: "full" | "icon" | "text" // keeping full/icon variants for compatibility
  className?: string
  animated?: boolean
}

export function Logo({ 
  size = "md", 
  variant = "full", // default to full typography
  className = "",
  animated = true 
}: LogoProps) {

  const textSizes = {
    sm: "text-lg",
    md: "text-2xl",
    lg: "text-4xl",
    xl: "text-6xl"
  }

  const dotSizes = {
    sm: "h-1 w-1 ml-0.5",
    md: "h-1.5 w-1.5 ml-1",
    lg: "h-2 w-2 ml-1.5",
    xl: "h-3.5 w-3.5 ml-2"
  }

  // Collapsed Sidebar Initial state
  const isIconOnly = variant === "icon"

  return (
    <div className={cn(
      "inline-flex items-center font-extrabold tracking-tighter select-none transition-all duration-300 group",
      className
    )}>
      {isIconOnly ? (
        // Collapsed "ST." typographic logo
        <span className={cn("flex items-end leading-none", textSizes[size])}>
          <span className="text-foreground transition-colors duration-300 group-hover:text-blue-500">S</span>
          <span className="bg-gradient-to-r from-blue-500 via-cyan-500 to-teal-400 bg-clip-text text-transparent">T</span>
          <span className={cn(
            "rounded-full bg-cyan-400 animate-pulse shadow-[0_0_8px_#22d3ee]",
            dotSizes[size]
          )} />
        </span>
      ) : (
        // Expanded "SparkleTest." full typographic logo
        <span className={cn("flex items-end leading-none", textSizes[size])}>
          <span className="text-foreground transition-colors duration-300 group-hover:text-blue-500">Sparkle</span>
          <span className="bg-gradient-to-r from-blue-500 via-cyan-500 to-teal-400 bg-clip-text text-transparent ml-0.5">Test</span>
          <span className={cn(
            "rounded-full bg-cyan-400 animate-pulse shadow-[0_0_10px_#22d3ee] dark:shadow-[0_0_15px_#22d3ee]",
            dotSizes[size]
          )} />
        </span>
      )}
    </div>
  )
}

// Typographic logo for login page
export function LoginLogo({ className = "" }: { className?: string }) {
  return (
    <Logo size="lg" variant="full" className={className} animated />
  )
}

// Typographic logo for register page
export function RegisterLogo({ className = "" }: { className?: string }) {
  return (
    <Logo size="lg" variant="full" className={className} animated />
  )
}
