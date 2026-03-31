import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl, formatSessionsCount } from "@/utils";
import { searchHelpers } from "@/api/helpersApi";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  Star,
  ArrowRight,
  X,
  User,
  Smartphone,
  Mail,
  Printer,
  Wifi,
  Video,
  Globe,
  MessageSquare,
  Languages,
  Clock,
  TrendingUp,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { skillLabels } from "@/components/skillConfig";
import SeniorFriendlyBadge from "@/components/helper/SeniorFriendlyBadge";
import HelperBadges from "@/components/helper/HelperBadges";
import PublicHeader from "@/components/landing/PublicHeader";
import { useAuth } from "@/lib/AuthContext";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";

// skillLabels is now imported from skillConfig

const PAGE_SIZE = 10;

const BADGE_FILTERS = [
  { key: "rising_helper", label: "Rising Talent" },
  { key: "top_rated_helper", label: "Top Rated" },
  { key: "pro_helper", label: "Pro Helper" },
];

const dummyBio =
  "Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since the 1500s, when an unknown printer took a galley of type and scrambled it to make a type specimen book. It has survived not only five centuries, but also the leap into electronic typesetting, remaining essentially unchanged. It was popularised in the 1960s with the release of Letraset sheets containing Lorem Ipsum passages, and more recently with desktop publishing software like Aldus PageMaker including versions of Lorem Ipsum.";

const getSkillColor = (skillId) => {
  // Generate consistent colors based on skill category
  const colors = [
    "bg-blue-100 text-blue-800",
    "bg-green-100 text-green-800",
    "bg-purple-100 text-purple-800",
    "bg-red-100 text-red-800",
    "bg-yellow-100 text-yellow-800",
    "bg-indigo-100 text-indigo-800",
    "bg-pink-100 text-pink-800",
    "bg-cyan-100 text-cyan-800",
  ];
  const hash = skillId
    .split("")
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return colors[hash % colors.length];
};

export default function HelperDiscovery() {
  const { isAuthenticated, role } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [isSeniorUser, setIsSeniorUser] = useState(false);
  const [priceFilter, setPriceFilter] = useState("any");
  const [ratingFilter, setRatingFilter] = useState("any");
  const [badgeFilters, setBadgeFilters] = useState([]);
  const [page, setPage] = useState(1);

  const customerEmail =
    typeof window !== "undefined" ? localStorage.getItem("user_email") : null;
  const isCustomerLoggedIn = Boolean(
    !!customerEmail || (isAuthenticated && role === "customer"),
  );

  // Check for search query in URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const query = params.get("search");
    if (query) {
      setSearchQuery(query);
      setActiveSearch(query);
    }
  }, []);

  const {
    data: helpersResponse,
    isLoading,
    isFetching,
  } = useQuery({
    queryKey: [
      "helpers-search",
      activeSearch,
      priceFilter,
      ratingFilter,
      badgeFilters,
      page,
    ],
    queryFn: () => {
      const keyword = activeSearch?.trim();
      return searchHelpers({
        search: keyword || undefined,
        is_available: true,
        status: "all", // include pending/unapproved helpers so matching still works in dev
        page,
        per_page: PAGE_SIZE,
        price_tier: priceFilter !== "any" ? priceFilter : undefined,
        rating_tier: ratingFilter !== "any" ? ratingFilter : undefined,
        badges: badgeFilters.length > 0 ? badgeFilters : undefined,
      });
    },
  });

  const helpers = helpersResponse?.items ?? [];
  const meta = helpersResponse?.meta ?? {};
  const totalHelpers = meta.total ?? helpers.length;
  const totalPages = meta.total_pages ?? 1;

  const handleSearch = (e) => {
    e.preventDefault();
    setActiveSearch(searchQuery.trim());
  };

  const clearSearch = () => {
    setSearchQuery("");
    setActiveSearch("");
    setPage(1);
  };

  const clearAllFilters = () => {
    setSearchQuery("");
    setActiveSearch("");
    setPriceFilter("any");
    setRatingFilter("any");
    setBadgeFilters([]);
    setPage(1);
  };

  // Helper function to get filter labels for display
  const getFilterLabel = (type, value) => {
    if (type === "price") {
      const labels = {
        lt30: "Under $30",
        "30to50": "$30 – $50",
        gt50: "$50+",
      };
      return labels[value] || value;
    }
    if (type === "rating") {
      const labels = {
        "4plus": "4.0+ stars",
        "45plus": "4.5+ stars",
        "5": "5.0 stars",
      };
      return labels[value] || value;
    }
    if (type === "badge") {
      const badge = BADGE_FILTERS.find((b) => b.key === value);
      return badge?.label || value;
    }
    return value;
  };

  const handleRequestCustomHelp = () => {
    const customHelpUrl = createPageUrl("CustomHelp");

    if (!isCustomerLoggedIn) {
      navigate(
        createPageUrl("UserSignup") +
          `?returnUrl=${encodeURIComponent(customHelpUrl)}`,
      );
      return;
    }

    navigate(customHelpUrl);
  };

  // Auto-search on input change with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery.trim() !== activeSearch) {
        setActiveSearch(searchQuery.trim());
        setPage(1);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const toggleBadgeFilter = (badgeKey) => {
    setBadgeFilters((current) =>
      current.includes(badgeKey)
        ? current.filter((b) => b !== badgeKey)
        : [...current, badgeKey],
    );
    setPage(1);
  };

  // Calculate senior score for ranking
  const calculateSeniorScore = (helper) => {
    if (!helper.traits) return 0;
    return (
      (helper.traits.patience || 0) +
      (helper.traits.clarity || 0) +
      (helper.traits.senior_comfort || 0) +
      (helper.traits.friendliness || 0) +
      (helper.traits.calmness || 0)
    );
  };

  // Filter flags used for empty states (server already applies filters)
  const trimmedSearch = activeSearch.trim().toLowerCase();
  const hasSearch = trimmedSearch.length > 0;
  const hasActiveFilters =
    priceFilter !== "any" || ratingFilter !== "any" || badgeFilters.length > 0;

  // Sort helpers for "best match" ordering (server already pre-sorts; this keeps UI consistent)
  const filteredHelpers = [...helpers].sort((a, b) => {
    if (isSeniorUser) {
      if (a.senior_friendly && !b.senior_friendly) return -1;
      if (!a.senior_friendly && b.senior_friendly) return 1;

      const aScore = calculateSeniorScore(a);
      const bScore = calculateSeniorScore(b);
      if (aScore !== bScore) return bScore - aScore;

      const aPrefersSeniors = a.preferred_user_types?.some(
        (t) => t === "Seniors (65+)" || t === "Adults 50–64",
      );
      const bPrefersSeniors = b.preferred_user_types?.some(
        (t) => t === "Seniors (65+)" || t === "Adults 50–64",
      );
      if (aPrefersSeniors && !bPrefersSeniors) return -1;
      if (!aPrefersSeniors && bPrefersSeniors) return 1;
    }

    const aIsBoosted =
      a.boosted_until && new Date(a.boosted_until) > new Date();
    const bIsBoosted =
      b.boosted_until && new Date(b.boosted_until) > new Date();
    if (aIsBoosted && !bIsBoosted) return -1;
    if (!aIsBoosted && bIsBoosted) return 1;
    return (b.average_rating || 0) - (a.average_rating || 0);
  });

  const isBoosted = (helper) =>
    helper.boosted_until && new Date(helper.boosted_until) > new Date();

  // Quick filter categories with static color classes
  const quickFilters = [
    {
      label: "iPhone Help",
      icon: Smartphone,
      activeClass:
        "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-blue-500/30",
    },
    {
      label: "Gmail",
      icon: Mail,
      activeClass:
        "bg-gradient-to-r from-red-600 to-red-700 text-white shadow-red-500/30",
    },
    {
      label: "Printer",
      icon: Printer,
      activeClass:
        "bg-gradient-to-r from-purple-600 to-purple-700 text-white shadow-purple-500/30",
    },
    {
      label: "Wi-Fi",
      icon: Wifi,
      activeClass:
        "bg-gradient-to-r from-green-600 to-green-700 text-white shadow-green-500/30",
    },
    {
      label: "Zoom",
      icon: Video,
      activeClass:
        "bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-indigo-500/30",
    },
    {
      label: "Android",
      icon: Smartphone,
      activeClass:
        "bg-gradient-to-r from-emerald-600 to-emerald-700 text-white shadow-emerald-500/30",
    },
  ];

  return (
    // <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-white">
    <div className="bg-gradient-to-br from-slate-50 via-blue-50/20 to-white">
      <PublicHeader />
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Hero Section with Search */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-4xl mx-auto mb-8 sm:mb-12"
        >
          {/* Hero Title */}
          <div className="mb-4">
            {/* <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-100/50 rounded-full mb-4"
            >
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span className="text-sm font-medium text-blue-700">
                Trusted by thousands of users
              </span>
            </motion.div> */}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 mb-2 leading-tight">
              Find Your Perfect{" "}
              <span className="bg-gradient-to-r from-blue-600 to-emerald-600 bg-clip-text text-transparent">
                Tech Helper
              </span>
            </h1>
            <p className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
              Connect with friendly, patient tech experts ready to help you
              master your devices
            </p>
          </div>

          {/* Enhanced Search Bar + Custom Request CTA */}
          <div className="max-w-4xl mx-auto mb-6 flex flex-col md:flex-row gap-3 md:gap-4 items-stretch md:items-center">
            <form onSubmit={handleSearch} className="relative flex-1">
              <motion.div whileFocus={{ scale: 1.01 }} className="relative">
                <div className="absolute left-5 top-1/2 -translate-y-1/2 z-10">
                  <Search className="w-5 h-5 sm:w-6 sm:h-6 text-gray-400" />
                </div>
                <Input
                  type="text"
                  placeholder="What do you need help with? Try: iPhone, Gmail, Printer, Wi-Fi..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-14 sm:pl-16 pr-28 sm:pr-32 py-6 sm:py-7 text-base sm:text-lg rounded-2xl border-2 border-gray-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 shadow-xl shadow-gray-100/50 bg-white"
                />
                {searchQuery && (
                  <motion.button
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    type="button"
                    onClick={clearSearch}
                    className="absolute right-16 sm:right-32 top-2 sm:top-3 -translate-y-1/2 p-2 hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <X className="w-5 h-5 text-gray-400" />
                  </motion.button>
                )}
                <Button
                  type="submit"
                  className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-700 hover:to-emerald-700 rounded-xl px-4 sm:px-5 py-4 sm:py-5 text-white font-medium shadow-lg shadow-blue-500/30"
                >
                  <Search className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="hidden sm:inline">Search</span>
                </Button>
              </motion.div>
            </form>

            <Button
              type="button"
              onClick={handleRequestCustomHelp}
              variant="outline"
              className="w-full md:w-auto h-full md:h-auto whitespace-nowrap rounded-2xl border-2 border-blue-100 bg-white hover:bg-blue-50 text-blue-700 font-medium shadow-md shadow-blue-100 flex items-center justify-center px-4 sm:px-5 py-3 sm:py-4"
            >
              <MessageSquare className="w-5 h-5 mr-2" />
              <span className="text-sm sm:text-base">Request Custom Help</span>
            </Button>
          </div>

          {/* Enhanced Quick Filter Tags */}
          <div className="space-y-4">
            {/* Quick Filter Pills */}
            <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
              {quickFilters.map((filter, index) => {
                const Icon = filter.icon;
                const isActive = activeSearch
                  .toLowerCase()
                  .includes(filter.label.toLowerCase());
                return (
                  <motion.button
                    key={filter.label}
                    // initial={{ opacity: 0, y: 10 }}
                    // animate={{ opacity: 1, y: 0 }}
                    // transition={{ delay: 0.1 + index * 0.05 }}
                    // whileHover={{ scale: 1.05, y: 1.15 }}
                    // whileTap={{ scale: 0.95 }}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      delay: 0.1 + index * 0.05,
                      type: "spring",
                      stiffness: 500, // faster response
                      damping: 18, // less resistance
                    }}
                    whileHover={{
                      scale: 1.02,
                      y: -1,
                    }}
                    whileTap={{
                      scale: 0.95,
                    }}
                    onClick={() => {
                      setSearchQuery(filter.label);
                      setActiveSearch(filter.label);
                    }}
                    // className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium transition-all shadow-sm ${
                    //   isActive
                    //     ? filter.activeClass
                    //     : "bg-white text-gray-700 hover:bg-gray-50 border border-gray-200 hover:border-gray-300"
                    // }`}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium shadow-sm transition-colors ${
                      isActive
                        ? filter.activeClass
                        : "bg-white text-gray-700 hover:bg-gray-50 border border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{filter.label}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* Results Header with Stats */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div>
            {activeSearch ? (
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-gray-600 text-base sm:text-lg">
                  Found{" "}
                  <span className="font-bold text-gray-900 text-xl">
                    {totalHelpers}
                  </span>{" "}
                  {totalHelpers === 1 ? "helper" : "helpers"} for
                </p>
                <Badge
                  variant="secondary"
                  className="bg-blue-100 text-blue-700 border-blue-200 px-3 py-1 text-base font-medium"
                >
                  "{activeSearch}"
                </Badge>
              </div>
            ) : (
              <div>
                <p className="text-gray-600 text-sm sm:text-[1rem]">
                  Showing all{" "}
                  <span className="font-bold text-gray-900">
                    {totalHelpers}
                  </span>{" "}
                  available helpers
                </p>
                {totalHelpers > 0 && (
                  <p className="text-[0.80rem] text-gray-500 mt-1">
                    All helpers are verified and ready to help
                  </p>
                )}
              </div>
            )}
          </div>
          {(filteredHelpers.length > 0 || hasActiveFilters) && (
            <div className="w-full sm:w-auto flex flex-col items-stretch sm:items-end gap-2">
              {/* <div className="flex items-center justify-end gap-2 text-xs sm:text-sm text-gray-500">
                <TrendingUp className="w-4 h-4" />
                <span>Sorted by best match</span>
              </div> */}
              <div className="flex flex-wrap justify-end gap-2">
                {/* Price filter */}
                <div className="flex items-center gap-1.5">
                  <span className="text-[0.7rem] text-gray-500">Price</span>
                  <select
                    value={priceFilter}
                    onChange={(e) => setPriceFilter(e.target.value)}
                    className="text-xs sm:text-[0.8rem] border border-gray-200 rounded-full px-2.5 py-1 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="any">Any</option>
                    <option value="lt30">Under $30</option>
                    <option value="30to50">$30 – $50</option>
                    <option value="gt50">$50+</option>
                  </select>
                </div>

                {/* Rating filter */}
                <div className="flex items-center gap-1.5">
                  <span className="text-[0.7rem] text-gray-500">Rating</span>
                  <select
                    value={ratingFilter}
                    onChange={(e) => setRatingFilter(e.target.value)}
                    className="text-xs sm:text-[0.8rem] border border-gray-200 rounded-full px-2.5 py-1 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="any">Any</option>
                    <option value="4plus">4.0+ stars</option>
                    <option value="45plus">4.5+ stars</option>
                    <option value="5">5.0 stars</option>
                  </select>
                </div>

                {/* Helper type / badges filter */}
                <div className="flex items-center gap-1.5">
                  <span className="text-[0.7rem] text-gray-500 whitespace-nowrap">
                    Helper type
                  </span>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="flex items-center gap-1.5 text-[0.7rem] border border-gray-200 rounded-full px-3 py-1 bg-white text-gray-600 hover:bg-gray-50"
                      >
                        <span className="whitespace-nowrap">
                          {badgeFilters.length > 0 ? "Selected" : "Any"}
                        </span>
                        {badgeFilters.length > 0 && (
                          <span className="text-[0.7rem] text-blue-600 font-medium">
                            ({badgeFilters.length})
                          </span>
                        )}
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {BADGE_FILTERS.map((badge) => {
                        const isActive = badgeFilters.includes(badge.key);
                        return (
                          <DropdownMenuItem
                            key={badge.key}
                            onClick={() => toggleBadgeFilter(badge.key)}
                            className={`cursor-pointer text-sm px-3 py-1.5 ${
                              isActive
                                ? "font-medium text-blue-600 bg-blue-50"
                                : ""
                            }`}
                          >
                            {badge.label}
                          </DropdownMenuItem>
                        );
                      })}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </div>
          )}
        </motion.div>
        {/* Helper Grid */}
        {isLoading || isFetching ? (
          <div className="grid sm:grid-cols-1 lg:grid-cols-3 gap-2 sm:gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card
                key={i}
                className="animate-pulse border-2 border-gray-100 overflow-hidden"
              >
                <CardContent className="p-6">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-20 h-20 bg-gray-200 rounded-2xl flex-shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-5 bg-gray-200 rounded w-3/4" />
                      <div className="h-4 bg-gray-200 rounded w-1/2" />
                      <div className="h-3 bg-gray-200 rounded w-2/3" />
                    </div>
                  </div>
                  <div className="space-y-2 mb-4">
                    <div className="h-4 bg-gray-200 rounded w-full" />
                    <div className="h-4 bg-gray-200 rounded w-5/6" />
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <div className="h-7 bg-gray-200 rounded-full w-20" />
                    <div className="h-7 bg-gray-200 rounded-full w-24" />
                    <div className="h-7 bg-gray-200 rounded-full w-16" />
                  </div>
                  <div className="flex items-center justify-between pt-4 mt-4 border-t border-gray-100">
                    <div className="h-6 bg-gray-200 rounded w-20" />
                    <div className="h-10 bg-gray-200 rounded-xl w-28" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredHelpers.length === 0 && (hasSearch || hasActiveFilters) ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mt-8 sm:mt-12"
          >
            {/* Applied Filters Section */}
            {(hasSearch || hasActiveFilters) && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="mb-6 bg-white rounded-2xl p-4 sm:p-6 border-2 border-gray-200 shadow-sm"
              >
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-sm sm:text-base font-semibold text-gray-900">
                    Applied Filters
                  </h4>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={clearAllFilters}
                    className="text-xs sm:text-sm rounded-full border-gray-300 hover:bg-gray-50"
                  >
                    <X className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                    Clear All
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {hasSearch && (
                    <Badge
                      variant="secondary"
                      className="bg-blue-100 text-blue-700 border-blue-200 px-3 py-1.5 text-sm font-medium flex items-center gap-2"
                    >
                      <span>Search:</span>
                      <span className="font-semibold">"{activeSearch}"</span>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery("");
                          setActiveSearch("");
                          setPage(1);
                        }}
                        className="ml-1 hover:bg-blue-200 rounded-full p-0.5 transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  )}
                  {priceFilter !== "any" && (
                    <Badge
                      variant="secondary"
                      className="bg-purple-100 text-purple-700 border-purple-200 px-3 py-1.5 text-sm font-medium flex items-center gap-2"
                    >
                      <span>Price:</span>
                      <span className="font-semibold">
                        {getFilterLabel("price", priceFilter)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setPriceFilter("any");
                          setPage(1);
                        }}
                        className="ml-1 hover:bg-purple-200 rounded-full p-0.5 transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  )}
                  {ratingFilter !== "any" && (
                    <Badge
                      variant="secondary"
                      className="bg-yellow-100 text-yellow-700 border-yellow-200 px-3 py-1.5 text-sm font-medium flex items-center gap-2"
                    >
                      <span>Rating:</span>
                      <span className="font-semibold">
                        {getFilterLabel("rating", ratingFilter)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setRatingFilter("any");
                          setPage(1);
                        }}
                        className="ml-1 hover:bg-yellow-200 rounded-full p-0.5 transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  )}
                  {badgeFilters.length > 0 &&
                    badgeFilters.map((badgeKey) => (
                      <Badge
                        key={badgeKey}
                        variant="secondary"
                        className="bg-indigo-100 text-indigo-700 border-indigo-200 px-3 py-1.5 text-sm font-medium flex items-center gap-2"
                      >
                        <span>Type:</span>
                        <span className="font-semibold">
                          {getFilterLabel("badge", badgeKey)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setBadgeFilters((current) =>
                              current.filter((b) => b !== badgeKey)
                            );
                            setPage(1);
                          }}
                          className="ml-1 hover:bg-indigo-200 rounded-full p-0.5 transition-colors"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </Badge>
                    ))}
                </div>
              </motion.div>
            )}

            {/* Empty State Message */}
            <div className="text-center">
              <div className="bg-gradient-to-br from-blue-50 via-emerald-50 to-blue-50 rounded-3xl p-8 sm:p-10 md:p-12 border-2 border-blue-100 shadow-xl inline-block max-w-2xl w-full">
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="max-w-2xl mx-auto"
                >
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-emerald-500 rounded-2xl mx-auto mb-6 flex items-center justify-center shadow-lg">
                    <MessageSquare className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 mb-3">
                    Can't find the right helper?
                  </h3>
                  <p className="text-gray-600 text-base sm:text-lg mb-8 leading-relaxed">
                    {hasSearch || hasActiveFilters
                      ? "No helpers match your current filters. Try adjusting your search criteria or request custom help."
                      : "Tell us what you need and we'll match you with the best available helper who specializes in exactly what you're looking for."}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
                    {(hasSearch || hasActiveFilters) && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={clearAllFilters}
                        size="lg"
                        className="px-6 py-5 text-base sm:text-lg rounded-2xl border-2 border-gray-300 hover:bg-gray-50"
                      >
                        <X className="w-5 h-5 mr-2" />
                        Clear Filters
                      </Button>
                    )}
                    <Button
                      type="button"
                      onClick={handleRequestCustomHelp}
                      size="lg"
                      className="bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-700 hover:to-emerald-700 px-8 py-6 text-base sm:text-lg rounded-2xl shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-500/40 transition-all"
                    >
                      <MessageSquare className="w-5 h-5 mr-2" />
                      Request Custom Help
                    </Button>
                  </div>
                </motion.div>
              </div>
            </div>
          </motion.div>
        ) : totalHelpers === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16 sm:py-20"
          >
            <div className="max-w-xl mx-auto p-8 bg-white rounded-3xl border border-dashed border-gray-300 shadow-sm">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gray-100 flex items-center justify-center">
                <User className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-2xl font-semibold text-gray-900 mb-2">
                No helpers are available yet
              </h3>
              <p className="text-sm text-gray-600 mb-6 leading-relaxed">
                We&apos;re onboarding friendly tech helpers right now. Check
                back soon, or tell us what you need and we&apos;ll notify
                suitable helpers.
              </p>
              <Button
                type="button"
                onClick={handleRequestCustomHelp}
                size="lg"
                className="bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-700 hover:to-emerald-700 text-white rounded-xl shadow-lg shadow-blue-500/30"
              >
                <MessageSquare className="w-5 h-5 mr-2" />
                Request Custom Help
              </Button>
            </div>
          </motion.div>
        ) : (
          // <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
          <div className="grid sm:grid-cols-1 lg:grid-cols-3 gap-2 sm:gap-4">
            <AnimatePresence mode="popLayout">
              {filteredHelpers.map((helper, index) => {
                const base60 = helper.rate_60_minutes ?? helper.hourly_rate;
                const num60 = Number(base60);
                const rate60 = num60 > 0 ? Math.round(num60) : null;
                const rate30Raw =
                  helper.rate_30_minutes ?? (num60 > 0 ? num60 / 2 : null);
                const rate30 =
                  rate30Raw != null && Number(rate30Raw) > 0
                    ? Math.round(Number(rate30Raw))
                    : null;

                const profileUrl =
                  createPageUrl("HelperProfile") + `?id=${helper.id}`;

                const rating =
                  helper.average_rating != null &&
                  Number(helper.average_rating) >= 0
                    ? Number(helper.average_rating).toFixed(1)
                    : "0.0";
                const sessionsCount = helper.total_sessions ?? 0;

                return (
                  <motion.div
                    key={helper.id}
                    layout
                    initial={{ opacity: 0, y: 20, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{
                      delay: index * 0.03,
                      duration: 0.3,
                      layout: { duration: 0.2 },
                    }}
                    whileHover={{ y: -4 }}
                  >
                    <Link to={profileUrl}>
                      <Card className="h-full overflow-hidden group cursor-pointer transition-all duration-300 rounded-2xl border border-gray-200 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-500/10 bg-white">
                        <CardContent className="p-4 sm:p-5 flex flex-col h-full">
                          <div className="flex-1">
                            {/* Header with photo and name */}
                            <div className="flex items-start gap-3 mb-4">
                              <div className="relative flex-shrink-0">
                                <motion.div
                                  whileHover={{ scale: 1.05 }}
                                  className="w-20 h-20 rounded-xl overflow-hidden bg-gray-100 ring-1 ring-gray-200"
                                >
                                  {helper.profile_picture_url ? (
                                    <img
                                      src={helper.profile_picture_url}
                                      alt={helper.display_name}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                      <User className="w-10 h-10 sm:w-12 sm:h-12 text-gray-400" />
                                    </div>
                                  )}
                                </motion.div>
                                {helper.is_available && (
                                  <motion.div
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    // className="absolute -bottom-1 -right-1 w-6 h-6 sm:w-7 sm:h-7 bg-emerald-500 rounded-full border-3 border-white flex items-center justify-center shadow-lg"
                                    className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-white shadow-md"
                                  >
                                    {/* <motion.div
                                      animate={{ scale: [1, 1.2, 1] }}
                                      transition={{
                                        repeat: Infinity,
                                        duration: 2,
                                      }}
                                      className="w-2.5 h-2.5 sm:w-3 sm:h-3 bg-white rounded-full"
                                    /> */}
                                  </motion.div>
                                )}
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-start gap-2 mb-2">
                                  <h3 className="font-semibold text-lg text-gray-900 truncate">
                                    {helper.display_name}
                                  </h3>
                                  {helper.senior_friendly && (
                                    <SeniorFriendlyBadge />
                                  )}
                                </div>
                                {helper.badges?.length > 0 && (
                                  <HelperBadges
                                    badges={helper.badges}
                                    size="tiny"
                                    className="mt-1.5"
                                  />
                                )}
                                {/* <div className="flex items-center gap-2 mb-2 flex-wrap"> */}
                                <div className="flex items-center gap-3 mt-2 flex-wrap">
                                  <div className="flex items-center gap-1 bg-yellow-50 px-2 py-0.5 rounded-md">
                                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                                    <span className="font-bold text-gray-900 text-sm">
                                      {rating}
                                    </span>
                                  </div>
                                  <span className="text-gray-300">•</span>
                                  <div className="flex items-center gap-1 text-gray-600">
                                    <Clock className="w-3.5 h-3.5" />
                                    <span className="text-sm text-gray-500">
                                      {formatSessionsCount(sessionsCount)}{" "}
                                      sessions
                                    </span>
                                  </div>
                                </div>
                                <div className="space-y-1 mt-2 flex gap-4 justify-start items-center">
                                  {helper.country && (
                                    // <div className="flex items-center gap-1.5 text-gray-500">
                                    <div className="flex items-center gap-1.5 text-gray-500 text-sm">
                                      <Globe className="w-3.5 h-3.5" />
                                      <span className="text-xs sm:text-sm">
                                        {helper.country}
                                      </span>
                                    </div>
                                  )}
                                  {helper.languages &&
                                    helper.languages.length > 0 && (
                                      // <div className="flex items-center gap-1.5 text-gray-500">
                                      <div className="flex items-center gap-1.5 text-gray-500 text-sm">
                                        <Languages className="w-3.5 h-3.5" />
                                        <span className="text-xs sm:text-sm">
                                          {helper.languages
                                            .slice(0, 2)
                                            .join(", ")}
                                          {helper.languages.length > 2 &&
                                            ` +${helper.languages.length - 2}`}
                                        </span>
                                      </div>
                                    )}
                                </div>
                              </div>
                            </div>

                            {/* Bio */}
                            <p
                              className={`text-gray-600 text-xs sm:text-sm leading-relaxed mb-0 line-clamp-2`}
                            >
                              {helper.bio ||
                                "Experienced tech helper ready to assist you."}
                            </p>
                            {helper.bio.length > 120 && (
                              <button className="text-blue-600 text-xs sm:text-sm font-medium hover:underline">
                                Read more
                              </button>
                            )}

                            {/* Skills */}
                            <div className="flex flex-wrap gap-1.5 mt-3 mb-4">
                              {helper.skills?.slice(0, 3).map((skill) => (
                                <Badge
                                  key={skill}
                                  variant="secondary"
                                  className={`${getSkillColor(
                                    skill,
                                  )} font-medium px-2.5 py-1 text-xs border-0`}
                                >
                                  {skillLabels[skill] || skill}
                                </Badge>
                              ))}
                              {helper.skills?.length > 4 && (
                                <Popover>
                                  <PopoverTrigger asChild>
                                    <button type="button">
                                      <Badge
                                        variant="secondary"
                                        className="text-xs font-medium px-2.5 py-1 rounded-md bg-gray-100 text-gray-700"
                                      >
                                        +{helper.skills.length - 3}
                                      </Badge>
                                    </button>
                                  </PopoverTrigger>
                                  <PopoverContent
                                    align="start"
                                    className="w-56 p-3"
                                  >
                                    <p className="text-xs font-semibold text-gray-700 mb-2">
                                      All skills
                                    </p>
                                    <div className="flex flex-wrap gap-1.5">
                                      {helper.skills.map((skill) => (
                                        <span
                                          key={skill}
                                          className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-700"
                                        >
                                          {skillLabels[skill] || skill}
                                        </span>
                                      ))}
                                    </div>
                                  </PopoverContent>
                                </Popover>
                              )}
                            </div>
                          </div>

                          {/* Price and CTA - Fixed at bottom */}
                          <div className="flex items-center justify-between pt-3 mt-auto border-t border-gray-100">
                            <div>
                              <div className="flex items-baseline gap-1">
                                <span className="text-xl font-semibold text-gray-900">
                                  {rate60 != null ? `$${rate60}` : "—"}
                                </span>
                                <span className="text-xs text-gray-400">
                                  {rate60 != null ? "/60 min" : ""}
                                </span>
                              </div>
                              <p className="text-[11px] text-gray-400 mt-0.5">
                                {rate30 != null
                                  ? `30 min from $${rate30}`
                                  : rate60 != null
                                    ? "Rates vary by duration"
                                    : "Contact for rate"}
                              </p>
                            </div>
                            <div className="flex-shrink-0">
                              <Button
                                // className="bg-gradient-to-r from-gray-900 to-gray-800 hover:from-blue-600 hover:to-emerald-600 rounded-xl px-5 sm:px-6 py-5 sm:py-6 text-white font-medium shadow-lg transition-all duration-300 group-hover:shadow-xl group-hover:scale-105 pointer-events-none"
                                // onClick={(e) => e.preventDefault()}
                                className="bg-gray-900 hover:bg-gradient-to-r hover:from-blue-600 hover:to-emerald-600 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-white font-medium shadow-md transition-all duration-300 group-hover:scale-[1.03] pointer-events-none"
                                onClick={(e) => e.preventDefault()}
                              >
                                {/* <span className="hidden sm:inline">View</span> */}
                                View Profile
                                {/* <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" /> */}
                                <ArrowRight />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
        {/* Pagination – always show when there are helpers, even if only one page */}
        {totalHelpers > 0 && (
          <div className="mt-8 flex items-center justify-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              className="rounded-full px-3"
            >
              Previous
            </Button>
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
              (pageNumber) => (
                <Button
                  key={pageNumber}
                  variant={pageNumber === page ? "default" : "outline"}
                  size="sm"
                  className={`rounded-full w-8 h-8 p-0 text-sm ${
                    pageNumber === page ? "" : "bg-white"
                  }`}
                  disabled={pageNumber === page}
                  onClick={() => setPage(pageNumber)}
                >
                  {pageNumber}
                </Button>
              ),
            )}
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() =>
                setPage((prev) => (prev < totalPages ? prev + 1 : prev))
              }
              className="rounded-full px-3"
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
