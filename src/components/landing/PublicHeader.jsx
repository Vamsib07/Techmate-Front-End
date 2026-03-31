import React from "react";
import { Link, useLocation } from "react-router-dom";
import { LogIn, Monitor, ChevronDown, UserPlus, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/lib/AuthContext";
import { createPageUrl, getUserIdentifierFromStorage } from "@/utils";

/**
 * Lightweight public header that shows login options for visitors.
 * Hidden automatically once any local session/auth is detected.
 */
export default function PublicHeader() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const hasHelperSession =
    typeof window !== "undefined" && localStorage.getItem("helper_email");
  const hasCustomerSession =
    typeof window !== "undefined" && getUserIdentifierFromStorage();
  const hasToken =
    typeof window !== "undefined" && localStorage.getItem("token");
  const isAnyLoggedIn = Boolean(
    isAuthenticated || hasToken || hasHelperSession || hasCustomerSession
  );

  if (isAnyLoggedIn) return null;

  return (
    <header className="sticky top-0 z-50 w-full bg-white/80 backdrop-blur-md border-b border-gray-200/50 shadow-sm">
      <div className="container mx-auto px-6 py-6 flex items-center justify-between">
        <Link
          to={createPageUrl("HelperDiscovery")}
          className="flex items-center gap-3 group"
        >
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-emerald-400 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105">
            <Monitor className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold text-gray-900">TechBuddy</span>
        </Link>

        <div className="flex items-center gap-3">
          <Link
            to={
              location.pathname === "/" ||
              location.pathname === "/Home" ||
              location.pathname === "/index.html"
                ? "#how-it-works"
                : createPageUrl("Home") + "#how-it-works"
            }
            onClick={(e) => {
              const onHome =
                location.pathname === "/" ||
                location.pathname === "/Home" ||
                location.pathname === "/index.html";
              if (onHome) {
                e.preventDefault();
                document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" });
              }
            }}
            className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100/80 rounded-xl transition-all border border-transparent hover:border-gray-200/60"
          >
            <HelpCircle className="w-4 h-4" />
            <span>How It Works</span>
          </Link>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100/80 rounded-xl transition-all group border border-gray-200/60 hover:border-gray-300"
              >
                <LogIn className="w-4 h-4" />
                <span>Log in</span>
                <ChevronDown className="w-3.5 h-3.5 transition-transform duration-200 group-data-[state=open]:rotate-180" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44 mt-2">
              <DropdownMenuItem asChild>
                <Link
                  to={createPageUrl("HelperLogin")}
                  className="cursor-pointer flex items-center gap-2 w-full"
                >
                  <span>Helper</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link
                  to={createPageUrl("UserLogin")}
                  className="cursor-pointer flex items-center gap-2 w-full"
                >
                  <span>Customer</span>
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl transition-all bg-gray-900 text-white hover:bg-gray-800 shadow-sm"
              >
                <UserPlus className="w-4 h-4" />
                <span>Sign up</span>
                <ChevronDown className="w-3.5 h-3.5 transition-transform duration-200 group-data-[state=open]:rotate-180" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44 mt-2">
              <DropdownMenuItem asChild>
                <Link
                  to={createPageUrl("HelperSignup")}
                  className="cursor-pointer flex items-center gap-2 w-full"
                >
                  <span>Helper</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link
                  to={createPageUrl("UserSignup")}
                  className="cursor-pointer flex items-center gap-2 w-full"
                >
                  <span>Customer</span>
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}

