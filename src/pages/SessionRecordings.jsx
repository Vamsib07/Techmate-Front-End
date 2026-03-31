import React, { useState } from 'react';
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Monitor,
  Play,
  Download,
  Trash2,
  Search,
  Clock,
  Calendar,
  HardDrive,
  User,
  AlertCircle,
  Video,
  BarChart3,
  Filter,
  SortDesc,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import HelperHeader from "@/components/helper/HelperHeader";
import CustomerHeader from "@/components/customer/CustomerHeader";

export default function SessionRecordings() {
  const [selectedRecording, setSelectedRecording] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showPlayer, setShowPlayer] = useState(false);
  const [videoUrl, setVideoUrl] = useState("");
  const [sortBy, setSortBy] = useState("date"); // date, duration, size

  // Detect user role from localStorage
  const userRole =
    typeof window !== "undefined" ? localStorage.getItem("role") : null;
  const isHelper = userRole === "helper";

  const { data: user } = useQuery({
    queryKey: ["user"],
    queryFn: () => base44.auth.me(),
  });

  const { data: recordings = [], isLoading: recordingsLoading } = useQuery({
    queryKey: ["session-recordings", user?.email],
    queryFn: async () => {
      const user = await base44.auth.me();
      // Filter by helper_email for helpers, user_email for customers
      const filterKey = isHelper ? "helper_email" : "user_email";
      return base44.entities.SessionRecording.filter(
        { [filterKey]: user.email },
        "-created_date"
      );
    },
    enabled: !!user,
  });

  const { data: requests = [] } = useQuery({
    queryKey: ["requests-for-recordings", user?.email],
    queryFn: async () => {
      const user = await base44.auth.me();
      // Filter by helper_id for helpers, user_email for customers
      const filterKey = isHelper ? "helper_id" : "user_email";
      return base44.entities.HelpRequest.filter({ [filterKey]: user.email });
    },
    enabled: !!user,
  });

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handlePlayRecording = async (recording) => {
    try {
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl(
        {
          file_uri: recording.recording_url,
          expires_in: 3600,
        }
      );
      setVideoUrl(signed_url);
      setSelectedRecording(recording);
      setShowPlayer(true);
    } catch (error) {
      console.error("Failed to load recording:", error);
      alert("Failed to load recording");
    }
  };

  const handleDownload = async (recording) => {
    try {
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl(
        {
          file_uri: recording.recording_url,
          expires_in: 300,
        }
      );
      window.open(signed_url, "_blank");
    } catch (error) {
      console.error("Failed to download:", error);
    }
  };

  const handleDelete = async (recordingId) => {
    if (
      !confirm(
        "Are you sure you want to delete this recording? This cannot be undone."
      )
    ) {
      return;
    }
    try {
      await base44.entities.SessionRecording.update(recordingId, {
        status: "deleted",
      });
      window.location.reload();
    } catch (error) {
      console.error("Failed to delete:", error);
    }
  };

  const enrichedRecordings = recordings
    .filter((r) => r.status !== "deleted")
    .map((recording) => {
      const request = requests.find((req) => req.id === recording.request_id);
      return { ...recording, request };
    });

  const filteredRecordings = enrichedRecordings.filter((rec) => {
    const searchTarget = isHelper ? rec.user_email : rec.helper_email;
    return (
      searchTarget?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rec.request?.title?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  const totalStorage = recordings
    .filter((r) => r.status !== "deleted")
    .reduce((sum, r) => sum + (r.file_size_mb || 0), 0);

  // Calculate statistics
  const totalRecordings = enrichedRecordings.length;
  const totalDuration = enrichedRecordings.reduce(
    (sum, r) => sum + (r.duration_seconds || 0),
    0
  );
  const recentRecordings = enrichedRecordings.filter((r) => {
    const recordingDate = new Date(r.created_date);
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return recordingDate >= weekAgo;
  }).length;

  // Sort recordings
  const sortedRecordings = [...filteredRecordings].sort((a, b) => {
    if (sortBy === "date") {
      return new Date(b.created_date) - new Date(a.created_date);
    } else if (sortBy === "duration") {
      return (b.duration_seconds || 0) - (a.duration_seconds || 0);
    } else if (sortBy === "size") {
      return (b.file_size_mb || 0) - (a.file_size_mb || 0);
    }
    return 0;
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* {isHelper ? <HelperHeader /> : <CustomerHeader />} */}

      <div className="container mx-auto px-6 py-8 max-w-7xl">
        {/* Page Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-pink-500 rounded-2xl flex items-center justify-center">
              <Video className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Session Recordings
              </h1>
              <p className="text-gray-600">
                Review and manage your session recordings
              </p>
            </div>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-gradient-to-br from-blue-50 to-white border-blue-100">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-600 mb-1">
                    Total Recordings
                  </p>
                  <p className="text-3xl font-bold text-gray-900">
                    {totalRecordings}
                  </p>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                  <Video className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-emerald-50 to-white border-emerald-100">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-emerald-600 mb-1">
                    Total Duration
                  </p>
                  <p className="text-3xl font-bold text-gray-900">
                    {Math.floor(totalDuration / 60)}m
                  </p>
                </div>
                <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
                  <Clock className="w-6 h-6 text-emerald-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-white border-purple-100">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-600 mb-1">
                    Storage Used
                  </p>
                  <p className="text-3xl font-bold text-gray-900">
                    {totalStorage.toFixed(1)} MB
                  </p>
                </div>
                <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                  <HardDrive className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-50 to-white border-orange-100">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-orange-600 mb-1">
                    This Week
                  </p>
                  <p className="text-3xl font-bold text-gray-900">
                    {recentRecordings}
                  </p>
                </div>
                <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                  <BarChart3 className="w-6 h-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Info Banner */}
        <Card className="mb-6 bg-blue-50 border-blue-100">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-blue-900 mb-1 text-sm">
                  Recording Privacy & Retention
                </h3>
                <p className="text-xs text-blue-800">
                  Recordings are stored securely and automatically deleted after
                  90 days. Only you have access to your recordings. Use them for
                  quality review or dispute resolution.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Search and Filter Bar */}
        <div className="mb-6 flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Search by user email or session title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 py-6 rounded-xl"
            />
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              className={`gap-2 rounded-xl ${
                sortBy === "date" ? "bg-gray-100" : ""
              }`}
              onClick={() => setSortBy("date")}
            >
              <Calendar className="w-4 h-4" />
              Date
            </Button>
            <Button
              variant="outline"
              className={`gap-2 rounded-xl ${
                sortBy === "duration" ? "bg-gray-100" : ""
              }`}
              onClick={() => setSortBy("duration")}
            >
              <Clock className="w-4 h-4" />
              Duration
            </Button>
            <Button
              variant="outline"
              className={`gap-2 rounded-xl ${
                sortBy === "size" ? "bg-gray-100" : ""
              }`}
              onClick={() => setSortBy("size")}
            >
              <HardDrive className="w-4 h-4" />
              Size
            </Button>
          </div>
        </div>

        {/* Recordings Grid */}
        {recordingsLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : sortedRecordings.length === 0 ? (
          <Card className="p-12 text-center border-2 border-dashed">
            <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-50 rounded-full mx-auto mb-6 flex items-center justify-center">
              <Video className="w-10 h-10 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              {searchQuery ? "No recordings found" : "No recordings yet"}
            </h3>
            <p className="text-gray-600 mb-6 max-w-md mx-auto">
              {searchQuery
                ? "Try adjusting your search query to find what you're looking for."
                : "Start recording your sessions to review them later or use for dispute resolution. Recordings will appear here automatically."}
            </p>
            {!searchQuery && (
              <Link to={createPageUrl("HelperDashboard")}>
                <Button className="bg-blue-600 hover:bg-blue-700">
                  Go to Dashboard
                </Button>
              </Link>
            )}
          </Card>
        ) : (
          <>
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-gray-600">
                Showing{" "}
                <span className="font-semibold text-gray-900">
                  {sortedRecordings.length}
                </span>{" "}
                recording{sortedRecordings.length !== 1 ? "s" : ""}
              </p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {sortedRecordings.map((recording, index) => (
                <motion.div
                  key={recording.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index * 0.05, 0.3) }}
                >
                  <Card className="hover:shadow-xl transition-all hover:-translate-y-1 border-2 hover:border-blue-100">
                    <CardContent className="p-5">
                      {/* Thumbnail Area */}
                      <div
                        className="relative mb-4 aspect-video bg-gradient-to-br from-gray-900 to-gray-700 rounded-xl overflow-hidden group cursor-pointer"
                        onClick={() => handlePlayRecording(recording)}
                      >
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                            <Play className="w-8 h-8 text-white fill-white" />
                          </div>
                        </div>
                        {recording.status === "processing" && (
                          <div className="absolute top-2 right-2">
                            <Badge className="bg-blue-500 text-white">
                              Processing...
                            </Badge>
                          </div>
                        )}
                        <div className="absolute bottom-2 left-2">
                          <Badge className="bg-black/70 text-white text-xs">
                            {formatDuration(recording.duration_seconds || 0)}
                          </Badge>
                        </div>
                      </div>

                      {/* Recording Info */}
                      <div className="mb-3">
                        <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2 leading-tight">
                          {recording.request?.title || "Session Recording"}
                        </h3>
                        <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
                          <User className="w-3.5 h-3.5" />
                          <span className="truncate">
                            {isHelper
                              ? recording.user_email
                              : recording.helper_email}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-gray-500">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            {new Date(
                              recording.created_date
                            ).toLocaleDateString()}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <HardDrive className="w-3.5 h-3.5" />
                            {recording.file_size_mb} MB
                          </div>
                        </div>
                      </div>

                      {recording.retention_until && (
                        <div className="mb-3 px-3 py-2 bg-yellow-50 border border-yellow-100 rounded-lg">
                          <p className="text-xs text-yellow-800">
                            <span className="font-medium">Auto-deletes:</span>{" "}
                            {new Date(
                              recording.retention_until
                            ).toLocaleDateString()}
                          </p>
                        </div>
                      )}

                      {/* Status Badge */}
                      <div className="mb-3">
                        <Badge
                          className={`w-full justify-center ${
                            recording.status === "available"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : recording.status === "processing"
                              ? "bg-blue-50 text-blue-700 border-blue-200"
                              : "bg-gray-50 text-gray-700 border-gray-200"
                          }`}
                          variant="outline"
                        >
                          {recording.status === "available"
                            ? "✓ Available"
                            : recording.status === "processing"
                            ? "⏳ Processing"
                            : recording.status}
                        </Badge>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-2">
                        <Button
                          onClick={() => handlePlayRecording(recording)}
                          disabled={recording.status !== "available"}
                          className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl"
                          size="sm"
                        >
                          <Play className="w-4 h-4 mr-1.5" />
                          Play
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownload(recording)}
                          disabled={recording.status !== "available"}
                          className="rounded-xl border-gray-200 hover:border-blue-300 hover:bg-blue-50"
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(recording.id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50 border-gray-200 hover:border-red-200 rounded-xl"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Video Player Modal */}
      <Dialog open={showPlayer} onOpenChange={setShowPlayer}>
        <DialogContent className="max-w-5xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="text-xl">
              {selectedRecording?.request?.title || "Session Recording"}
            </DialogTitle>
            <div className="flex items-center gap-4 text-sm text-gray-500 pt-1">
              <div className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                {isHelper
                  ? selectedRecording?.user_email
                  : selectedRecording?.helper_email}
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                {selectedRecording &&
                  new Date(selectedRecording.created_date).toLocaleString()}
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {selectedRecording &&
                  formatDuration(selectedRecording.duration_seconds || 0)}
              </div>
            </div>
          </DialogHeader>
          {videoUrl && (
            <div className="aspect-video bg-black rounded-xl overflow-hidden shadow-2xl">
              <video
                src={videoUrl}
                controls
                className="w-full h-full"
                autoPlay
                controlsList="nodownload"
              />
            </div>
          )}
          <div className="flex items-center justify-between pt-2">
            <p className="text-xs text-gray-500">
              This recording is private and secure. Only you can view it.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                selectedRecording && handleDownload(selectedRecording)
              }
              className="gap-2"
            >
              <Download className="w-3.5 h-3.5" />
              Download
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}