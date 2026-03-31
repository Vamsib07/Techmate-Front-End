// @ts-nocheck
import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getUserProfile, updateUserProfile, uploadUserProfileImage } from '@/api/userApi';
import { getUserIdentifierFromStorage, validatePhoneNumber } from '@/utils';
import { getPaymentMethods, addPaymentMethod, deletePaymentMethod, setDefaultPaymentMethod } from '@/api/paymentsApi';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { UploadCloud, CreditCard, Star, AlertCircle, Trash2, Loader2 } from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';

const stripePromise = loadStripe(
  import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || "pk_test_placeholder"
);

// Payment Method Form Component
const PaymentMethodForm = ({ onSuccess, onCancel }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [name, setName] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!stripe || !elements) {
      setError('Stripe not loaded. Please refresh the page.');
      return;
    }

    const cardElement = elements.getElement(CardElement);
    if (!cardElement) {
      setError('Card element not found');
      return;
    }

    setIsProcessing(true);

    try {
      // Create payment method
      const { error: createError, paymentMethod } = await stripe.createPaymentMethod({
        type: 'card',
        card: cardElement,
      });

      if (createError) {
        setError(createError.message || 'Failed to create payment method');
        setIsProcessing(false);
        return;
      }

      if (paymentMethod) {
        onSuccess({ paymentMethodId: paymentMethod.id, name: name.trim() || null });
      }
    } catch (err) {
      setError(err.message || 'An error occurred');
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Label (optional)
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Personal, Work, etc."
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Card Information
        </label>
        <div className="p-4 border-2 border-gray-200 rounded-lg bg-white">
          <CardElement
            options={{
              style: {
                base: {
                  fontSize: "16px",
                  color: "#424770",
                  "::placeholder": {
                    color: "#aab7c4",
                  },
                },
                invalid: {
                  color: "#9e2146",
                },
              },
            }}
          />
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      <div className="flex gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="flex-1"
          disabled={isProcessing}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={!stripe || isProcessing}
          className="flex-1 bg-gray-900 hover:bg-gray-800"
        >
          {isProcessing ? 'Adding...' : 'Add Payment Method'}
        </Button>
      </div>
    </form>
  );
};

export default function UserProfile() {
  const queryClient = useQueryClient();
  const userEmail = (typeof window !== 'undefined' && getUserIdentifierFromStorage()) || '';

  // Canonical profile state used for the read-only view
  const [displayName, setDisplayName] = useState('');
  const [mobile, setMobile] = useState('');
  const [profilePicture, setProfilePicture] = useState('');
  const [previewImage, setPreviewImage] = useState('');

  // Editable copy used inside the modal dialog (mirrors helper flow)
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editMobile, setEditMobile] = useState('');
  const [editProfilePicture, setEditProfilePicture] = useState('');
  const [editPreviewImage, setEditPreviewImage] = useState('');
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);

  const { data: user, isLoading } = useQuery({
    queryKey: ['user', userEmail],
    queryFn: () => getUserProfile(userEmail),
    enabled: !!userEmail,
  });

  // Payment methods query
  const { data: paymentMethods = [], isLoading: isLoadingPaymentMethods, refetch: refetchPaymentMethods } = useQuery({
    queryKey: ['payment-methods'],
    queryFn: getPaymentMethods,
  });

  // Add payment method mutation
  const addPaymentMutation = useMutation({
    mutationFn: async ({ paymentMethodId, name }) => {
      return await addPaymentMethod(paymentMethodId, name);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['payment-methods']);
      queryClient.invalidateQueries(['user', userEmail]);
      setShowAddPayment(false);
      toast.success('Payment method added successfully!');
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to add payment method');
    }
  });

  // Set default payment method mutation
  const setDefaultMutation = useMutation({
    mutationFn: async (id) => {
      return await setDefaultPaymentMethod(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['payment-methods']);
      queryClient.invalidateQueries(['user', userEmail]);
      toast.success('Default payment method updated');
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to set default payment method');
    }
  });

  // Delete payment method mutation
  const deletePaymentMutation = useMutation({
    mutationFn: async (id) => {
      return await deletePaymentMethod(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['payment-methods']);
      queryClient.invalidateQueries(['user', userEmail]);
      setPendingDeleteId(null);
      setShowDeleteConfirm(false);
      toast.success('Payment method deleted');
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to delete payment method');
    }
  });

  useEffect(() => {
    if (user) {
      // Prefer the primary name field; fall back to first_name or any existing display_name
      setDisplayName(user.name || user.first_name || user.display_name || '');
      setMobile(user.mobile || '');
      setProfilePicture(user.profile_picture_url || '');
      setPreviewImage(user.profile_picture_url || '');
      setSelectedFile(null);
    }
  }, [user]);

  const updateProfile = useMutation({
    mutationFn: async () => {
      // Validate phone number if provided
      if (editMobile && editMobile.trim()) {
        const phoneValidation = validatePhoneNumber(editMobile);
        if (!phoneValidation.valid) {
          throw new Error(phoneValidation.message || 'Invalid phone number format');
        }
      }
      
      await updateUserProfile({
        email: userEmail,
        // Keep both name and first_name aligned with the chosen display name
        name: editDisplayName,
        first_name: editDisplayName,
        mobile: editMobile || null,
        profile_picture_url: editProfilePicture || null,
      });
    },
    onSuccess: () => {
      // Update canonical state from the edit buffer so the summary reflects changes immediately
      setDisplayName(editDisplayName);
      setMobile(editMobile);
      setProfilePicture(editProfilePicture);
      setPreviewImage(editPreviewImage);
      setShowEditProfile(false);
      // Ensure all places that depend on the user profile see fresh data
      queryClient.invalidateQueries({ queryKey: ['user', userEmail] });
      queryClient.invalidateQueries({ queryKey: ['current-user-profile'] });
      queryClient.invalidateQueries({ queryKey: ['current-user'] });
      toast.success('Profile updated successfully');
    },
    onError: (err) => {
      toast.error(err?.message || 'Could not update profile');
    },
  });

  const handleImageChange = (file) => {
    // Used for the edit modal only
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Please upload a JPEG, PNG, or WebP image.');
      return;
    }

    const maxSizeBytes = 5 * 1024 * 1024; // 5 MB
    if (file.size > maxSizeBytes) {
      toast.error('Image is too large. Maximum size is 5 MB.');
      return;
    }

    setSelectedFile(file);

    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      setEditProfilePicture(result);
      setEditPreviewImage(result);
      setPreviewImage(result);
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setEditProfilePicture('');
    setEditPreviewImage('');
    setProfilePicture('');
    setPreviewImage('');
    setSelectedFile(null);
  };

  const uploadImageMutation = useMutation({
    mutationFn: async (file) => {
      const result = await uploadUserProfileImage(file);
      // API returns { profile_picture_url }
      const url = result?.profile_picture_url || result?.url || null;
      if (!url) {
        throw new Error('Failed to get uploaded image URL');
      }
      return url;
    },
    onError: (error) => {
      toast.error(error?.message || 'Failed to upload profile image');
    },
  });

  const handleSave = async () => {
    try {
      let nextProfileUrl = profilePicture;

      if (selectedFile) {
        const url = await uploadImageMutation.mutateAsync(selectedFile);
        nextProfileUrl = url;
        setProfilePicture(url);
        setSelectedFile(null);
      }

      await updateProfile.mutateAsync({
        email: userEmail,
        name: displayName,
        mobile: mobile || null,
        profile_picture_url: nextProfileUrl || null,
      });
    } catch (err) {
      // Errors are handled in individual mutations via toast
    }
  };

  const handleAddPayment = ({ paymentMethodId, name }) => {
    addPaymentMutation.mutate({ paymentMethodId, name });
  };

  const handleDeletePayment = () => {
    if (pendingDeleteId) {
      deletePaymentMutation.mutate(pendingDeleteId);
    }
  };

  const formatExpiryDate = (month, year) => {
    if (!month || !year) return '';
    const monthStr = String(month).padStart(2, '0');
    const yearStr = String(year).slice(-2);
    return `${monthStr}/${yearStr}`;
  };

  if (!userEmail) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-12">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">My Profile</h1>
        <p className="text-gray-600">No customer session found.</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <div className="flex items-start justify-between gap-4 mb-8">
        <div>
          <p className="text-sm uppercase tracking-wide text-blue-600 font-semibold">Customer</p>
          <h1 className="text-3xl font-bold text-gray-900 mt-2">My Profile</h1>
          <p className="text-gray-600 mt-2">
            View and update the details that helpers can see when connecting with you.
          </p>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm">
        <div className="border-b border-gray-100 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Account</h2>
            <p className="text-sm text-gray-600">Manage your contact details and display name.</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              // Initialize edit buffer from current canonical state when opening
              setEditDisplayName(displayName);
              setEditMobile(mobile);
              setEditProfilePicture(profilePicture);
              setEditPreviewImage(previewImage);
              setShowEditProfile(true);
            }}
            disabled={isLoading}
          >
            Edit
          </Button>
        </div>
        <div className="px-6 py-6 space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full overflow-hidden bg-gray-200 flex items-center justify-center">
              {previewImage ? (
                <img src={previewImage} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <span className="text-gray-500 text-sm">No photo</span>
              )}
            </div>
            <div>
              <p className="text-sm font-medium text-gray-900">
                {displayName || user?.first_name || user?.name || 'Customer'}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {user?.email || userEmail}
              </p>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
            <input
              type="email"
              value={user?.email || userEmail}
              readOnly
              className="w-full px-4 py-3 border border-gray-200 rounded-lg bg-gray-50 text-gray-600"
            />
            <p className="text-xs text-gray-500 mt-2">Used for sign-in and notifications.</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Display name</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your first name or nickname"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-gray-500 mt-2">
              We only show your display name to helpers during matching and sessions.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
            <input
              type="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="(555) 123-4567"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-gray-500 mt-2">Helpers may use this to coordinate if messaging fails.</p>
          </div>

          <div className="flex justify-end">
            <Button
              onClick={handleSave}
              disabled={updateProfile.isPending || uploadImageMutation.isPending || isLoading || !displayName.trim()}
              className="bg-gray-900 hover:bg-gray-800"
            >
              {uploadImageMutation.isPending || updateProfile.isPending ? 'Saving...' : 'Save changes'}
            </Button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Click "Edit" to update your profile details.
          </p>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm mt-8">
        <div className="border-b border-gray-100 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Payment methods</h2>
            <p className="text-sm text-gray-600">Manage how you pay for helper sessions.</p>
          </div>
          <Button variant="outline" onClick={() => setShowAddPayment(true)}>
            Add payment method
          </Button>
        </div>
        <div className="px-6 py-6 space-y-4">
          {isLoadingPaymentMethods ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            </div>
          ) : paymentMethods.length === 0 ? (
            <p className="text-gray-600 text-sm">No payment methods added yet.</p>
          ) : (
            paymentMethods.map((method) => (
              <div
                key={method.id}
                className="flex items-center justify-between border border-gray-100 rounded-xl px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <CreditCard className="w-5 h-5 text-gray-600" />
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-gray-900">
                        {method.name || (method.card_brand ? method.card_brand.charAt(0).toUpperCase() + method.card_brand.slice(1) : 'Card')} •••• {method.card_last4}
                      </p>
                      {method.is_default && (
                        <Badge className="bg-blue-100 text-blue-700 text-xs">
                          <Star className="w-3 h-3 mr-1" />
                          Default
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-gray-600">
                      Expires {formatExpiryDate(method.card_exp_month, method.card_exp_year)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {!method.is_default && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setDefaultMutation.mutate(method.id)}
                      disabled={setDefaultMutation.isPending}
                    >
                      Set Default
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setPendingDeleteId(method.id);
                      setShowDeleteConfirm(true);
                    }}
                    disabled={deletePaymentMutation.isPending}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <Dialog open={showAddPayment} onOpenChange={setShowAddPayment}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add payment method</DialogTitle>
            <DialogDescription>
              Securely add a new payment method using Stripe.
            </DialogDescription>
          </DialogHeader>
          <Elements stripe={stripePromise}>
            <PaymentMethodForm
              onSuccess={handleAddPayment}
              onCancel={() => setShowAddPayment(false)}
            />
          </Elements>
        </DialogContent>
      </Dialog>

      <Dialog open={showEditProfile} onOpenChange={setShowEditProfile}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit profile</DialogTitle>
            <DialogDescription>
              Update your display name, phone number, and profile photo.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 mt-2">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full overflow-hidden bg-gray-200 flex items-center justify-center">
                {editPreviewImage ? (
                  <img src={editPreviewImage} alt="Profile preview" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-gray-500 text-sm">No photo</span>
                )}
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-gray-700">Profile photo (optional)</label>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-300 cursor-pointer hover:bg-gray-50 text-sm font-medium">
                    <UploadCloud className="w-4 h-4" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageChange(e.target.files?.[0])}
                    />
                  </label>
                  {editPreviewImage && (
                    <Button type="button" variant="ghost" size="sm" onClick={clearImage}>
                      Remove
                    </Button>
                  )}
                </div>
                <p className="text-xs text-gray-500">
                  We store the image URL only; uploading is optional.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
              <input
                type="email"
                value={user?.email || userEmail}
                readOnly
                className="w-full px-4 py-3 border border-gray-200 rounded-lg bg-gray-50 text-gray-600"
              />
              <p className="text-xs text-gray-500 mt-2">Used for sign-in and notifications.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Display name</label>
              <input
                type="text"
                value={editDisplayName}
                onChange={(e) => setEditDisplayName(e.target.value)}
                placeholder="Your first name or nickname"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-2">
                We only show your display name to helpers during matching and sessions.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
              <input
                type="tel"
                value={editMobile}
                onChange={(e) => setEditMobile(e.target.value)}
                placeholder="(555) 123-4567"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-2">
                Helpers may use this to coordinate if messaging fails.
              </p>
            </div>

            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowEditProfile(false)}
                disabled={updateProfile.isPending}
              >
                Cancel
              </Button>
              <Button
                onClick={() => updateProfile.mutate()}
                disabled={updateProfile.isPending || isLoading || !editDisplayName.trim()}
                className="bg-gray-900 hover:bg-gray-800"
              >
                {updateProfile.isPending ? 'Saving...' : 'Save changes'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove payment method?</DialogTitle>
            <DialogDescription>
              This will delete the selected payment method from your account.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-3 mt-4">
            <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleDeletePayment} 
              className="bg-red-600 hover:bg-red-700"
              disabled={deletePaymentMutation.isPending}
            >
              {deletePaymentMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete'
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

