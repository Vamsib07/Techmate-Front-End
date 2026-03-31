import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { fetchHelperProfile } from "@/api/helpersApi";
import { getCurrentUserProfile, downloadUserData, deleteAccount, updateNotificationPreferences } from "@/api/userApi";
import { changePassword, updateTwoFactor } from "@/api/authApi";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeft, Mail, Lock, Bell, Shield, User, Eye, EyeOff, Loader2
} from "lucide-react";

export default function HelperAccountSettings() {
  const queryClient = useQueryClient();
  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    newRequests: true,
    sessionReminders: true,
    payoutAlerts: true,
    reviewNotifications: true
  });

  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [isDownloadingData, setIsDownloadingData] = useState(false);

  const helperEmail =
    (typeof window !== "undefined" && localStorage.getItem("helper_email")) ||
    "";

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me()
  });

  // Get current logged-in user profile using authenticated endpoint
  const { data: userProfile, isLoading: isLoadingProfile } = useQuery({
    queryKey: ["current-user-profile"],
    queryFn: () => getCurrentUserProfile(),
    refetchOnMount: true,
    refetchOnWindowFocus: false,
  });

  const { data: helperProfile } = useQuery({
    queryKey: ["helper-profile", helperEmail],
    queryFn: () =>
      fetchHelperProfile(
        helperEmail.includes("@")
          ? { email: helperEmail }
          : { mobile: helperEmail }
      ),
    enabled: !!helperEmail,
  });

  // Get two_factor_enabled from userProfile API response
  // Handle multiple data types: boolean, number (0/1), string ("true"/"false"), null, undefined
  const twoFactorEnabled = userProfile 
    ? (userProfile.two_factor_enabled === true || 
       userProfile.two_factor_enabled === 1 || 
       userProfile.two_factor_enabled === "true")
    : false;

  // Load notification preferences from userProfile when it's available
  useEffect(() => {
    if (userProfile?.notification_preferences) {
      setNotificationSettings({
        emailNotifications: userProfile.notification_preferences.emailNotifications ?? true,
        newRequests: userProfile.notification_preferences.newRequests ?? true,
        sessionReminders: userProfile.notification_preferences.sessionReminders ?? true,
        payoutAlerts: userProfile.notification_preferences.payoutAlerts ?? true,
        reviewNotifications: userProfile.notification_preferences.reviewNotifications ?? true,
      });
    }
  }, [userProfile]);

  const changePasswordMutation = useMutation({
    mutationFn: ({ currentPassword, newPassword, confirmPassword }) =>
      changePassword(currentPassword, newPassword, confirmPassword),
    onSuccess: () => {
      toast.success("Password changed successfully");
      setShowChangePasswordModal(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to change password");
    },
  });

  const updateTwoFactorMutation = useMutation({
    mutationFn: (enabled) => updateTwoFactor(enabled),
    onSuccess: (data, variables) => {
      // Update cache with the new value - use the response data if available, otherwise use variables
      const newValue = data?.two_factor_enabled !== undefined 
        ? Boolean(data.two_factor_enabled) 
        : Boolean(variables);
      
      queryClient.setQueryData(["current-user-profile"], (oldData) => {
        if (oldData) {
          return { ...oldData, two_factor_enabled: newValue };
        }
        return oldData;
      });
      // Invalidate to refetch from server to ensure we have the latest data
      queryClient.invalidateQueries({ queryKey: ["current-user-profile"] });
      toast.success(data?.message || (newValue ? "Two-factor authentication enabled" : "Two-factor authentication disabled"));
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to update two-factor authentication");
    },
  });

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error("All fields are required");
      return;
    }
    if (newPassword.length < 8) {
      toast.error("Password must be at least 8 characters long");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New password and confirm password do not match");
      return;
    }
    setIsChangingPassword(true);
    try {
      await changePasswordMutation.mutateAsync({ currentPassword, newPassword, confirmPassword });
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleToggle2FA = (enabled) => {
    updateTwoFactorMutation.mutate(enabled);
  };

  const updateNotificationPreferencesMutation = useMutation({
    mutationFn: (preferences) => updateNotificationPreferences(preferences),
    onSuccess: () => {
      toast.success("Notification preferences saved successfully");
      // Refetch user profile to get updated preferences
      queryClient.invalidateQueries({ queryKey: ["current-user-profile"] });
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to save notification preferences");
    },
  });

  const handleSaveNotifications = () => {
    updateNotificationPreferencesMutation.mutate(notificationSettings);
  };

  const handleDownloadData = async () => {
    setIsDownloadingData(true);
    try {
      await downloadUserData();
      toast.success("Your data has been downloaded successfully");
    } catch (error) {
      toast.error(error?.message || "Failed to download your data");
    } finally {
      setIsDownloadingData(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmation !== "DELETE") {
      toast.error("Please type 'DELETE' to confirm account deletion");
      return;
    }

    setIsDeletingAccount(true);
    try {
      await deleteAccount();
      toast.success("Your account has been deleted successfully");
      
      // Clear all localStorage data
      localStorage.clear();
      
      // Redirect to home page after a short delay
      setTimeout(() => {
        window.location.href = createPageUrl("HelperDiscovery");
      }, 1500);
    } catch (error) {
      toast.error(error?.message || "Failed to delete your account");
      setIsDeletingAccount(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-8 max-w-3xl">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">
          Account Settings
        </h1>

        {/* Account Information */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Account Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Name
              </label>
              <Input
                value={userProfile?.name || helperProfile?.display_name || ""}
                disabled
                className="bg-gray-50"
              />
              <p className="text-xs text-gray-500 mt-1">
                To change your name, edit your profile
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                <Mail className="w-4 h-4" />
                Email Address
              </label>
              <Input
                type="email"
                value={userProfile?.email || user?.email || helperProfile?.email || ""}
                disabled
                className="bg-gray-50"
              />
              <p className="text-xs text-gray-500 mt-1">
                Your primary email address (read-only)
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Password */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="w-5 h-5" />
              Password & Security
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-gray-600 mb-4">
                Manage your password and security settings
              </p>
              <Button variant="outline" onClick={() => setShowChangePasswordModal(true)}>
                <Lock className="w-4 h-4 mr-2" />
                Change Password
              </Button>
            </div>
            <div className="pt-4 border-t">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Two-Factor Authentication</p>
                  <p className="text-sm text-gray-500">
                    Add an extra layer of security
                  </p>
                </div>
                <Switch
                  checked={twoFactorEnabled}
                  onCheckedChange={handleToggle2FA}
                  disabled={updateTwoFactorMutation.isPending || isLoadingProfile}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5" />
              Notification Preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Email Notifications</p>
                <p className="text-sm text-gray-500">
                  Receive updates via email
                </p>
              </div>
              <Switch
                checked={notificationSettings.emailNotifications}
                onCheckedChange={(checked) =>
                  setNotificationSettings({
                    ...notificationSettings,
                    emailNotifications: checked,
                  })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">New Session Requests</p>
                <p className="text-sm text-gray-500">
                  Get notified when users request help
                </p>
              </div>
              <Switch
                checked={notificationSettings.newRequests}
                onCheckedChange={(checked) =>
                  setNotificationSettings({
                    ...notificationSettings,
                    newRequests: checked,
                  })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Session Reminders</p>
                <p className="text-sm text-gray-500">
                  Reminders before scheduled sessions
                </p>
              </div>
              <Switch
                checked={notificationSettings.sessionReminders}
                onCheckedChange={(checked) =>
                  setNotificationSettings({
                    ...notificationSettings,
                    sessionReminders: checked,
                  })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Payout Alerts</p>
                <p className="text-sm text-gray-500">
                  Updates about your earnings
                </p>
              </div>
              <Switch
                checked={notificationSettings.payoutAlerts}
                onCheckedChange={(checked) =>
                  setNotificationSettings({
                    ...notificationSettings,
                    payoutAlerts: checked,
                  })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Review Notifications</p>
                <p className="text-sm text-gray-500">
                  When you receive new reviews
                </p>
              </div>
              <Switch
                checked={notificationSettings.reviewNotifications}
                onCheckedChange={(checked) =>
                  setNotificationSettings({
                    ...notificationSettings,
                    reviewNotifications: checked,
                  })
                }
              />
            </div>

            <div className="pt-4">
              <Button
                onClick={handleSaveNotifications}
                className="w-full md:w-auto"
                disabled={updateNotificationPreferencesMutation.isPending}
              >
                {updateNotificationPreferencesMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Preferences"
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Privacy */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Privacy & Data
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-gray-600 mb-4">
                Manage your privacy settings and data
              </p>
              <div className="space-y-3">
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={handleDownloadData}
                  disabled={isDownloadingData}
                >
                  {isDownloadingData ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Downloading...
                    </>
                  ) : (
                    "Download My Data"
                  )}
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start text-red-600 hover:text-red-700"
                  onClick={() => setShowDeleteAccountModal(true)}
                  disabled={isDeletingAccount}
                >
                  Delete My Account
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Change Password Dialog */}
        <Dialog open={showChangePasswordModal} onOpenChange={setShowChangePasswordModal}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Change Password</DialogTitle>
              <DialogDescription>
                Enter your current password and choose a new password.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Current Password
                </label>
                <div className="relative">
                  <Input
                    type={showCurrentPassword ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  New Password
                </label>
                <div className="relative">
                  <Input
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={8}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Must be at least 8 characters long
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={8}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowChangePasswordModal(false);
                    setCurrentPassword("");
                    setNewPassword("");
                    setConfirmPassword("");
                  }}
                  disabled={isChangingPassword}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isChangingPassword}>
                  {isChangingPassword ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Changing...
                    </>
                  ) : (
                    "Change Password"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Delete Account Confirmation Dialog */}
        <Dialog open={showDeleteAccountModal} onOpenChange={setShowDeleteAccountModal}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-red-600">Delete My Account</DialogTitle>
              <DialogDescription>
                This action cannot be undone. This will permanently delete your account and remove all your data from our servers.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-sm text-red-800 font-medium mb-2">Warning:</p>
                <ul className="text-sm text-red-700 space-y-1 list-disc list-inside">
                  <li>All your data will be permanently deleted</li>
                  <li>You will lose access to all your sessions, reviews, and earnings</li>
                  <li>This action cannot be reversed</li>
                </ul>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Type <span className="font-bold text-red-600">DELETE</span> to confirm:
                </label>
                <Input
                  type="text"
                  value={deleteConfirmation}
                  onChange={(e) => setDeleteConfirmation(e.target.value)}
                  placeholder="DELETE"
                  className="uppercase"
                  disabled={isDeletingAccount}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowDeleteAccountModal(false);
                  setDeleteConfirmation("");
                }}
                disabled={isDeletingAccount}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={handleDeleteAccount}
                disabled={isDeletingAccount || deleteConfirmation !== "DELETE"}
              >
                {isDeletingAccount ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  "Delete My Account"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}