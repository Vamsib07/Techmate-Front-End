import React from "react";
import HelperHeader from "@/components/helper/HelperHeader";
import CustomerHeader from "@/components/customer/CustomerHeader";
import { useAuth } from "@/lib/AuthContext";
import { getUserIdentifierFromStorage } from "@/utils";

export default function Layout({ children, currentPageName }) {
  // const fullScreenPages = ["Session", "Inbox"];
  const fullScreenPages = ["Session", "VideoCall"];
  const { isAuthenticated, role } = useAuth();

  const localRole =
    typeof window !== "undefined"
      ? localStorage.getItem("role") ||
        (localStorage.getItem("helper_email") ? "helper" : null) ||
        (getUserIdentifierFromStorage() ? "customer" : null)
      : null;
  const hasLocalToken =
    typeof window !== "undefined" && !!localStorage.getItem("token");
  const hasLocalSession =
    typeof window !== "undefined" &&
    (hasLocalToken ||
      !!localStorage.getItem("helper_email") ||
      !!getUserIdentifierFromStorage());
  const isHelper = role === "helper" || localRole === "helper";
  const isCustomer = role === "customer" || localRole === "customer";

  const header = isHelper ? (
    <HelperHeader />
  ) : isCustomer ? (
    <CustomerHeader />
  ) : null;

  const suppressHeaderForPages = ["HelperSignup", "UserSignup"];
  const shouldShowHeader =
    !!header &&
    (isAuthenticated || hasLocalSession) &&
    !suppressHeaderForPages.includes(currentPageName);

  const pageWithHeader = (
    <div className="min-h-screen bg-white">
      {shouldShowHeader && header}
      {children}
    </div>
  );

  if (fullScreenPages.includes(currentPageName)) {
    return <>{children}</>;
  }

  return pageWithHeader;
}
