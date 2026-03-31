import React, { useState } from 'react';
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Monitor, Users, UserCheck, DollarSign, TrendingUp, Search,
  MoreVertical, CheckCircle2, XCircle, Clock, Star, AlertTriangle,
  BarChart3, PieChart, Activity, Filter, Download, Shield, MessageSquare,
  Eye, Trash2, Calendar, TrendingDown
} from "lucide-react";

const categoryLabels = {
  iphone: "iPhone", android: "Android", windows: "Windows", mac: "Mac",
  gmail: "Gmail", zoom: "Zoom", printer: "Printer", wifi: "Wi-Fi", other: "Other"
};

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedFlag, setSelectedFlag] = useState(null);
  const [selectedReview, setSelectedReview] = useState(null);
  const [adminNotes, setAdminNotes] = useState('');
  const queryClient = useQueryClient();

  const { data: allUsers = [] } = useQuery({
    queryKey: ['all-users'],
    queryFn: () => base44.entities.User.list()
  });

  const { data: helpers = [] } = useQuery({
    queryKey: ['all-helpers'],
    queryFn: () => base44.entities.HelperProfile.list()
  });

  const { data: requests = [] } = useQuery({
    queryKey: ['all-requests'],
    queryFn: () => base44.entities.HelpRequest.list()
  });

  const { data: flags = [] } = useQuery({
    queryKey: ['all-flags'],
    queryFn: () => base44.entities.SessionFlag.list()
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ['all-reviews'],
    queryFn: () => base44.entities.Review.list()
  });

  const { data: testimonials = [] } = useQuery({
    queryKey: ['all-testimonials'],
    queryFn: () => base44.entities.Testimonial.list()
  });

  const approveHelperMutation = useMutation({
    mutationFn: ({ id, status }) => base44.entities.HelperProfile.update(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries(['all-helpers']);
      toast.success('Helper status updated');
    }
  });

  const resolveFlagMutation = useMutation({
    mutationFn: ({ id, status, notes }) => 
      base44.entities.SessionFlag.update(id, { 
        status, 
        admin_notes: notes,
        resolution_date: new Date().toISOString()
      }),
    onSuccess: () => {
      queryClient.invalidateQueries(['all-flags']);
      setSelectedFlag(null);
      setAdminNotes('');
      toast.success('Flag resolved');
    }
  });

  const moderateTestimonialMutation = useMutation({
    mutationFn: ({ id, status }) => 
      base44.entities.Testimonial.update(id, { moderation_status: status }),
    onSuccess: () => {
      queryClient.invalidateQueries(['all-testimonials']);
      toast.success('Testimonial moderated');
    }
  });

  const deleteReviewMutation = useMutation({
    mutationFn: (id) => base44.entities.Review.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['all-reviews']);
      setSelectedReview(null);
      toast.success('Review deleted');
    }
  });

  const suspendUserMutation = useMutation({
    mutationFn: (email) => {
      // Find helper profile and suspend
      const helper = helpers.find(h => h.user_email === email || h.email === email);
      if (helper) {
        return base44.entities.HelperProfile.update(helper.id, { status: 'suspended' });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['all-helpers']);
      toast.success('User suspended');
    }
  });

  // Stats calculations
  const totalRevenue = requests.filter(r => r.status === 'completed').reduce((sum, r) => sum + (r.price || 0), 0);
  const completedSessions = requests.filter(r => r.status === 'completed').length;
  const pendingHelpers = helpers.filter(h => h.status === 'pending').length;
  const pendingFlags = flags.filter(f => f.status === 'pending' || f.status === 'under_review').length;
  const pendingTestimonials = testimonials.filter(t => t.moderation_status === 'pending').length;
  
  const categoryCounts = requests.reduce((acc, r) => {
    acc[r.category] = (acc[r.category] || 0) + 1;
    return acc;
  }, {});

  const topCategories = Object.entries(categoryCounts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 5);

  // Analytics - Last 7 days
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    return date.toISOString().split('T')[0];
  });

  const dailyStats = last7Days.map(date => {
    const dayRequests = requests.filter(r => r.created_date?.startsWith(date));
    return {
      date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      sessions: dayRequests.length,
      revenue: dayRequests.reduce((sum, r) => sum + (r.price || 0), 0)
    };
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <Link to={createPageUrl("HelperDiscovery")} className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-emerald-400 rounded-xl flex items-center justify-center">
              <Monitor className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900">TechBuddy</span>
            <Badge className="bg-purple-100 text-purple-700 ml-2">Admin</Badge>
          </Link>
          
          <Link to={createPageUrl("HelperDiscovery")}>
            <Button variant="outline">View Site</Button>
          </Link>
        </div>
      </header>

      <div className="container mx-auto px-6 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-0">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100">Total Users</p>
                  <p className="text-4xl font-bold mt-2">{allUsers.length}</p>
                </div>
                <Users className="w-12 h-12 text-blue-200" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white border-0">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-emerald-100">Active Helpers</p>
                  <p className="text-4xl font-bold mt-2">{helpers.filter(h => h.status === 'approved').length}</p>
                </div>
                <UserCheck className="w-12 h-12 text-emerald-200" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white border-0">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-100">Total Revenue</p>
                  <p className="text-4xl font-bold mt-2">${totalRevenue.toLocaleString()}</p>
                </div>
                <DollarSign className="w-12 h-12 text-purple-200" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white border-0">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-orange-100">Sessions Completed</p>
                  <p className="text-4xl font-bold mt-2">{completedSessions}</p>
                </div>
                <TrendingUp className="w-12 h-12 text-orange-200" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-white border border-gray-200 p-1 rounded-xl mb-6">
            <TabsTrigger value="overview" className="rounded-lg px-6 py-3 data-[state=active]:bg-gray-900 data-[state=active]:text-white">
              <BarChart3 className="w-4 h-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="users" className="rounded-lg px-6 py-3 data-[state=active]:bg-gray-900 data-[state=active]:text-white">
              <Users className="w-4 h-4 mr-2" />
              Users
            </TabsTrigger>
            <TabsTrigger value="helpers" className="rounded-lg px-6 py-3 data-[state=active]:bg-gray-900 data-[state=active]:text-white">
              <UserCheck className="w-4 h-4 mr-2" />
              Helpers {pendingHelpers > 0 && <Badge className="ml-2 bg-red-500">{pendingHelpers}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="sessions" className="rounded-lg px-6 py-3 data-[state=active]:bg-gray-900 data-[state=active]:text-white">
              <Activity className="w-4 h-4 mr-2" />
              Sessions
            </TabsTrigger>
            <TabsTrigger value="moderation" className="rounded-lg px-6 py-3 data-[state=active]:bg-gray-900 data-[state=active]:text-white">
              <Shield className="w-4 h-4 mr-2" />
              Moderation {(pendingFlags + pendingTestimonials) > 0 && <Badge className="ml-2 bg-red-500">{pendingFlags + pendingTestimonials}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="analytics" className="rounded-lg px-6 py-3 data-[state=active]:bg-gray-900 data-[state=active]:text-white">
              <BarChart3 className="w-4 h-4 mr-2" />
              Analytics
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview">
            <div className="grid lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PieChart className="w-5 h-5 text-gray-600" />
                    Top Categories
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {topCategories.map(([category, count], index) => (
                      <div key={category} className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                          ['bg-blue-100', 'bg-emerald-100', 'bg-purple-100', 'bg-orange-100', 'bg-pink-100'][index]
                        }`}>
                          <span className="text-lg font-bold text-gray-700">{index + 1}</span>
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between mb-1">
                            <span className="font-medium text-gray-900">{categoryLabels[category]}</span>
                            <span className="text-gray-500">{count} sessions</span>
                          </div>
                          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full ${
                                ['bg-blue-500', 'bg-emerald-500', 'bg-purple-500', 'bg-orange-500', 'bg-pink-500'][index]
                              }`}
                              style={{ width: `${(count / requests.length) * 100}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-gray-600" />
                    Recent Activity
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {requests.slice(0, 5).map((request) => (
                      <div key={request.id} className="flex items-center gap-4 p-3 bg-gray-50 rounded-xl">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                          request.status === 'completed' ? 'bg-emerald-100' :
                          request.status === 'pending' ? 'bg-yellow-100' : 'bg-blue-100'
                        }`}>
                          {request.status === 'completed' ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> :
                           request.status === 'pending' ? <Clock className="w-5 h-5 text-yellow-600" /> :
                           <Activity className="w-5 h-5 text-blue-600" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900 truncate">{request.title || categoryLabels[request.category]}</p>
                          <p className="text-sm text-gray-500">Customer request</p>
                        </div>
                        <Badge className={
                          request.status === 'completed' ? 'bg-emerald-100 text-emerald-800' :
                          request.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-blue-100 text-blue-800'
                        }>
                          {request.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>All Users</CardTitle>
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      placeholder="Search users..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 w-64"
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Joined</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allUsers.filter(u => 
                      u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      u.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
                    ).map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-medium">{user.full_name || 'N/A'}</TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>
                          <Badge className={user.role === 'admin' ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-800'}>
                            {user.role}
                          </Badge>
                        </TableCell>
                        <TableCell>{user.created_date && new Date(user.created_date).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Helpers Tab */}
          <TabsContent value="helpers">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Helper Applications</CardTitle>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {helpers
                    .filter(h => statusFilter === 'all' || h.status === statusFilter)
                    .map((helper) => (
                      <div key={helper.id} className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
                        <div className="w-14 h-14 bg-gray-200 rounded-xl overflow-hidden flex-shrink-0">
                          {helper.profile_picture_url ? (
                            <img src={helper.profile_picture_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-500">
                              {helper.display_name?.[0]}
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3">
                            <h4 className="font-semibold text-gray-900">{helper.display_name}</h4>
                            <Badge className={
                              helper.status === 'approved' ? 'bg-emerald-100 text-emerald-800' :
                              helper.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
                            }>
                              {helper.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-500 mt-1">{helper.user_email}</p>
                          <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                            <span>{helper.country}</span>
                            <span>•</span>
                            <span>
                              ${helper.rate_30_minutes ?? Math.round((helper.rate_60_minutes || helper.hourly_rate || 0) / 2)}
                              /30m
                            </span>
                            <span>•</span>
                            <span>${helper.rate_60_minutes ?? helper.hourly_rate}/60m</span>
                            <span>•</span>
                            <span>{helper.skills?.length || 0} skills</span>
                          </div>
                        </div>
                        {helper.status === 'pending' && (
                          <div className="flex items-center gap-2">
                            <Button
                              onClick={() => approveHelperMutation.mutate({ id: helper.id, status: 'approved' })}
                              className="bg-emerald-600 hover:bg-emerald-700"
                            >
                              <CheckCircle2 className="w-4 h-4 mr-2" />
                              Approve
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() => approveHelperMutation.mutate({ id: helper.id, status: 'suspended' })}
                              className="border-red-200 text-red-600 hover:bg-red-50"
                            >
                              <XCircle className="w-4 h-4 mr-2" />
                              Reject
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Sessions Tab */}
          <TabsContent value="sessions">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>All Sessions</CardTitle>
                <Button variant="outline">
                  <Download className="w-4 h-4 mr-2" />
                  Export
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Session</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Helper</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Price</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requests.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell className="font-medium">{request.title || 'N/A'}</TableCell>
                        <TableCell>{request.user_email}</TableCell>
                        <TableCell>{request.helper_id || '-'}</TableCell>
                        <TableCell>
                          <Badge className="bg-gray-100 text-gray-800">{categoryLabels[request.category]}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={
                            request.status === 'completed' ? 'bg-emerald-100 text-emerald-800' :
                            request.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                            request.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                            'bg-gray-100 text-gray-800'
                          }>
                            {request.status}
                          </Badge>
                        </TableCell>
                        <TableCell>${request.price || 0}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Moderation Tab */}
          <TabsContent value="moderation">
            <div className="space-y-6">
              {/* Flags Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                    Session Flags ({pendingFlags} pending)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {flags.length === 0 ? (
                      <p className="text-center text-gray-500 py-8">No flags reported</p>
                    ) : (
                      flags.map((flag) => (
                        <div key={flag.id} className="p-4 border border-gray-200 rounded-xl">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <Badge className={
                                  flag.status === 'resolved' ? 'bg-emerald-100 text-emerald-800' :
                                  flag.status === 'under_review' ? 'bg-blue-100 text-blue-800' :
                                  flag.status === 'dismissed' ? 'bg-gray-100 text-gray-800' :
                                  'bg-red-100 text-red-800'
                                }>
                                  {flag.status}
                                </Badge>
                                <Badge className={
                                  flag.severity === 'critical' ? 'bg-red-500 text-white' :
                                  flag.severity === 'high' ? 'bg-orange-100 text-orange-800' :
                                  flag.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                                  'bg-blue-100 text-blue-800'
                                }>
                                  {flag.severity} severity
                                </Badge>
                              </div>
                              <h4 className="font-semibold text-gray-900">
                                {flag.reason.replace(/_/g, ' ')}
                              </h4>
                              <p className="text-sm text-gray-600 mt-1">{flag.description}</p>
                              <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                                <span>Reported by: {flag.flagger_email}</span>
                                <span>•</span>
                                <span>Against: {flag.flagged_email}</span>
                                <span>•</span>
                                <span>{new Date(flag.created_date).toLocaleDateString()}</span>
                              </div>
                            </div>
                            {flag.status === 'pending' && (
                              <Button
                                onClick={() => setSelectedFlag(flag)}
                                variant="outline"
                                size="sm"
                              >
                                <Eye className="w-4 h-4 mr-2" />
                                Review
                              </Button>
                            )}
                          </div>
                          {flag.admin_notes && (
                            <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                              <p className="text-sm text-gray-700">
                                <span className="font-medium">Admin notes:</span> {flag.admin_notes}
                              </p>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Testimonials Moderation */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-blue-600" />
                    Testimonials Moderation ({pendingTestimonials} pending)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {testimonials.filter(t => t.moderation_status === 'pending').length === 0 ? (
                      <p className="text-center text-gray-500 py-8">No pending testimonials</p>
                    ) : (
                      testimonials.filter(t => t.moderation_status === 'pending').map((testimonial) => (
                        <div key={testimonial.id} className="p-4 border border-gray-200 rounded-xl">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <div className="flex items-center gap-1">
                                  {[...Array(5)].map((_, i) => (
                                    <Star key={i} className={`w-4 h-4 ${i < testimonial.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} />
                                  ))}
                                </div>
                                <span className="text-sm text-gray-600">by {testimonial.user_name}</span>
                              </div>
                              <p className="text-gray-900">{testimonial.review_text}</p>
                              <p className="text-sm text-gray-500 mt-2">
                                For helper: {testimonial.helper_id}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                onClick={() => moderateTestimonialMutation.mutate({ id: testimonial.id, status: 'approved' })}
                                size="sm"
                                className="bg-emerald-600 hover:bg-emerald-700"
                              >
                                <CheckCircle2 className="w-4 h-4 mr-2" />
                                Approve
                              </Button>
                              <Button
                                onClick={() => moderateTestimonialMutation.mutate({ id: testimonial.id, status: 'rejected' })}
                                variant="outline"
                                size="sm"
                                className="border-red-200 text-red-600 hover:bg-red-50"
                              >
                                <XCircle className="w-4 h-4 mr-2" />
                                Reject
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Reviews Management */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Star className="w-5 h-5 text-yellow-600" />
                    All Reviews ({reviews.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {reviews.length === 0 ? (
                      <p className="text-center text-gray-500 py-8">No reviews yet</p>
                    ) : (
                      reviews.slice(0, 15).map((review) => {
                        const reviewer = allUsers.find(u => u.email === (review.reviewerEmail || review.reviewer_email));
                        const reviewerName = reviewer?.displayName || reviewer?.full_name?.split(' ')[0] || review.reviewerEmail?.split('@')[0] || 'Anonymous';
                        
                        return (
                          <div key={review.id} className="flex items-start justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <div className="flex items-center gap-1">
                                  {[...Array(5)].map((_, i) => (
                                    <Star key={i} className={`w-4 h-4 ${i < review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} />
                                  ))}
                                </div>
                                <span className="text-sm font-medium text-gray-900">{reviewerName}</span>
                                <span className="text-xs text-gray-500">
                                  • {new Date(review.reviewDate || review.created_date).toLocaleDateString()}
                                </span>
                              </div>
                              <p className="text-sm text-gray-700 mb-2">
                                {review.reviewText || review.review_text || 'No text provided'}
                              </p>
                              <p className="text-xs text-gray-500">
                                For: {review.helperEmail || review.reviewee_email}
                              </p>
                            </div>
                            <Button
                              onClick={() => setSelectedReview(review)}
                              variant="ghost"
                              size="sm"
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics">
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Revenue Chart */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-emerald-600" />
                    Revenue Trend (Last 7 Days)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {dailyStats.map((stat, index) => (
                      <div key={index} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">{stat.date}</span>
                          <span className="font-semibold text-gray-900">${stat.revenue}</span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-full"
                            style={{ width: `${(stat.revenue / Math.max(...dailyStats.map(s => s.revenue))) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Session Volume */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-blue-600" />
                    Session Volume (Last 7 Days)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {dailyStats.map((stat, index) => (
                      <div key={index} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">{stat.date}</span>
                          <span className="font-semibold text-gray-900">{stat.sessions} sessions</span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-full"
                            style={{ width: `${(stat.sessions / Math.max(...dailyStats.map(s => s.sessions))) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Helper Performance */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <UserCheck className="w-5 h-5 text-purple-600" />
                    Top Performing Helpers
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Helper</TableHead>
                        <TableHead>Sessions</TableHead>
                        <TableHead>Rating</TableHead>
                        <TableHead>Revenue</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {helpers
                        .filter(h => h.status === 'approved')
                        .sort((a, b) => (b.total_sessions || 0) - (a.total_sessions || 0))
                        .slice(0, 10)
                        .map((helper) => (
                          <TableRow key={helper.id}>
                            <TableCell className="font-medium">{helper.display_name}</TableCell>
                            <TableCell>{helper.total_sessions || 0}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                                {helper.average_rating?.toFixed(1) || 'N/A'}
                              </div>
                            </TableCell>
                            <TableCell>${helper.total_earnings?.toFixed(0) || 0}</TableCell>
                            <TableCell>
                              <Badge className={helper.is_available ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-800'}>
                                {helper.is_available ? 'Available' : 'Offline'}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Flag Review Dialog */}
      <Dialog open={!!selectedFlag} onOpenChange={() => setSelectedFlag(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Review Flag</DialogTitle>
            <DialogDescription>
              Take action on this reported issue
            </DialogDescription>
          </DialogHeader>
          {selectedFlag && (
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Reported by</p>
                <p className="font-medium">{selectedFlag.flagger_email}</p>
                <p className="text-sm text-gray-600 mt-2 mb-1">Against</p>
                <p className="font-medium">{selectedFlag.flagged_email}</p>
                <p className="text-sm text-gray-600 mt-2 mb-1">Reason</p>
                <p className="font-medium">{selectedFlag.reason.replace(/_/g, ' ')}</p>
                <p className="text-sm text-gray-600 mt-2 mb-1">Description</p>
                <p>{selectedFlag.description}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Admin Notes
                </label>
                <Textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Add notes about your decision..."
                  rows={3}
                />
              </div>

              <div className="flex gap-3">
                <Button
                  onClick={() => resolveFlagMutation.mutate({ 
                    id: selectedFlag.id, 
                    status: 'resolved', 
                    notes: adminNotes 
                  })}
                  disabled={resolveFlagMutation.isPending}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                >
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Resolve
                </Button>
                <Button
                  onClick={() => {
                    suspendUserMutation.mutate(selectedFlag.flagged_email);
                    resolveFlagMutation.mutate({ 
                      id: selectedFlag.id, 
                      status: 'resolved', 
                      notes: adminNotes + ' [User suspended]' 
                    });
                  }}
                  disabled={resolveFlagMutation.isPending}
                  variant="outline"
                  className="flex-1 border-red-200 text-red-600 hover:bg-red-50"
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Suspend User
                </Button>
                <Button
                  onClick={() => resolveFlagMutation.mutate({ 
                    id: selectedFlag.id, 
                    status: 'dismissed', 
                    notes: adminNotes 
                  })}
                  disabled={resolveFlagMutation.isPending}
                  variant="outline"
                  className="flex-1"
                >
                  Dismiss
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Review Delete Confirmation */}
      <Dialog open={!!selectedReview} onOpenChange={() => setSelectedReview(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Review</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this review? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {selectedReview && (
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-1 mb-2">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className={`w-4 h-4 ${i < selectedReview.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} />
                  ))}
                </div>
                <p className="text-sm">{selectedReview.reviewText || selectedReview.review_text || 'No text'}</p>
                <p className="text-xs text-gray-500 mt-2">
                  by {selectedReview.reviewerEmail || selectedReview.reviewer_email}
                </p>
                <p className="text-xs text-gray-500">
                  for {selectedReview.helperEmail || selectedReview.reviewee_email}
                </p>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => setSelectedReview(null)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => deleteReviewMutation.mutate(selectedReview.id)}
                  disabled={deleteReviewMutation.isPending}
                  className="flex-1 bg-red-600 hover:bg-red-700"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  {deleteReviewMutation.isPending ? 'Deleting...' : 'Delete'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}