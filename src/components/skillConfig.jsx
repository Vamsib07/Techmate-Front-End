import { 
  Smartphone, Monitor, Mail, Wifi, Printer, Video, HelpCircle, 
  Globe, Camera, Settings, HardDrive, Cloud, Lock, Users, FileText,
  Tv, Headphones, Database, Share2
} from "lucide-react";

export const skillCategories = [
  // iPhone Help
  { id: "iphone_help", label: "iPhone Help", icon: Smartphone, category: "iPhone" },
  { id: "iphone_navigation", label: "iPhone Navigation", icon: Smartphone, category: "iPhone" },
  { id: "icloud_help", label: "iCloud Help", icon: Cloud, category: "iPhone" },
  { id: "storage_full", label: "Storage Full", icon: HardDrive, category: "iPhone" },
  { id: "installing_apps", label: "Installing Apps", icon: Smartphone, category: "iPhone" },
  { id: "notifications_not_working", label: "Notifications Not Working", icon: Smartphone, category: "iPhone" },
  { id: "photo_camera_help", label: "Photo/Camera Help", icon: Camera, category: "iPhone" },

  // Android Help
  { id: "android_help", label: "Android Help", icon: Smartphone, category: "Android" },
  { id: "android_navigation", label: "Android Navigation", icon: Smartphone, category: "Android" },
  { id: "play_store_problems", label: "Play Store Problems", icon: Smartphone, category: "Android" },
  { id: "app_installation", label: "App Installation", icon: Smartphone, category: "Android" },
  { id: "device_performance", label: "Device Performance", icon: Settings, category: "Android" },
  { id: "notifications", label: "Notifications", icon: Smartphone, category: "Android" },

  // Email Help
  { id: "gmail", label: "Gmail", icon: Mail, category: "Email" },
  { id: "outlook", label: "Outlook", icon: Mail, category: "Email" },
  { id: "yahoo_mail", label: "Yahoo Mail", icon: Mail, category: "Email" },
  { id: "password_resets", label: "Password Resets", icon: Lock, category: "Email" },
  { id: "inbox_organization", label: "Inbox Organization", icon: FileText, category: "Email" },
  { id: "email_not_sending", label: "Email Not Sending", icon: Mail, category: "Email" },

  // Windows Computer Help
  { id: "windows_slow", label: "Slow Computer", icon: Monitor, category: "Windows" },
  { id: "file_navigation", label: "File Navigation", icon: FileText, category: "Windows" },
  { id: "program_installation", label: "Program Installation", icon: Monitor, category: "Windows" },
  { id: "browser_issues", label: "Browser Issues", icon: Globe, category: "Windows" },
  { id: "popup_problems", label: "Pop-up Problems", icon: Monitor, category: "Windows" },
  { id: "basic_troubleshooting", label: "Basic Troubleshooting", icon: Settings, category: "Windows" },

  // Mac Computer Help
  { id: "mac_finder", label: "Finder Navigation", icon: Monitor, category: "Mac" },
  { id: "mac_updates", label: "Mac Updates", icon: Monitor, category: "Mac" },
  { id: "mac_app_installation", label: "App Installation", icon: Monitor, category: "Mac" },
  { id: "slow_mac", label: "Slow Mac", icon: Monitor, category: "Mac" },
  { id: "icloud_syncing", label: "iCloud Syncing", icon: Cloud, category: "Mac" },
  { id: "screenshot_help", label: "Screenshot Help", icon: Camera, category: "Mac" },

  // Wi-Fi & Internet Help
  { id: "wifi_not_connecting", label: "Wi-Fi Not Connecting", icon: Wifi, category: "Wi-Fi & Internet" },
  { id: "slow_internet", label: "Slow Internet", icon: Wifi, category: "Wi-Fi & Internet" },
  { id: "router_modem_setup", label: "Router/Modem Setup", icon: Wifi, category: "Wi-Fi & Internet" },
  { id: "connecting_devices", label: "Connecting Devices", icon: Wifi, category: "Wi-Fi & Internet" },
  { id: "internet_drops", label: "Internet Drop Issues", icon: Wifi, category: "Wi-Fi & Internet" },

  // Printer Help
  { id: "printer_offline", label: "Printer Offline", icon: Printer, category: "Printer" },
  { id: "wireless_printing", label: "Wireless Printing Setup", icon: Printer, category: "Printer" },
  { id: "paper_jams", label: "Paper Jams", icon: Printer, category: "Printer" },
  { id: "printing_from_phone", label: "Printing from Phone", icon: Printer, category: "Printer" },
  { id: "printer_drivers", label: "Drivers Not Working", icon: Printer, category: "Printer" },

  // Zoom / Teams / Google Meet Help
  { id: "zoom_camera", label: "Camera Not Working", icon: Video, category: "Video Calls" },
  { id: "zoom_microphone", label: "Microphone Issues", icon: Headphones, category: "Video Calls" },
  { id: "zoom_screen_sharing", label: "Screen Sharing", icon: Share2, category: "Video Calls" },
  { id: "zoom_meeting_setup", label: "Meeting Setup", icon: Video, category: "Video Calls" },
  { id: "zoom_backgrounds", label: "Virtual Backgrounds", icon: Video, category: "Video Calls" },

  // Social Media Help
  { id: "facebook", label: "Facebook", icon: Users, category: "Social Media" },
  { id: "instagram", label: "Instagram", icon: Camera, category: "Social Media" },
  { id: "whatsapp", label: "WhatsApp", icon: Smartphone, category: "Social Media" },
  { id: "privacy_settings", label: "Privacy Settings", icon: Lock, category: "Social Media" },
  { id: "account_recovery", label: "Resetting Account Access", icon: Lock, category: "Social Media" },

  // Online Account & App Help
  { id: "bank_app", label: "Bank App Login", icon: Lock, category: "Online Accounts" },
  { id: "paypal", label: "PayPal", icon: Globe, category: "Online Accounts" },
  { id: "apple_pay_google_pay", label: "Apple Pay / Google Pay", icon: Smartphone, category: "Online Accounts" },
  { id: "amazon", label: "Amazon Account Issues", icon: Globe, category: "Online Accounts" },
  { id: "online_ordering", label: "Online Ordering", icon: Globe, category: "Online Accounts" },

  // Device Setup
  { id: "new_phone_setup", label: "New Phone Setup", icon: Smartphone, category: "Device Setup" },
  { id: "data_transfer", label: "Transfer Data to New Phone", icon: Database, category: "Device Setup" },
  { id: "smart_tv_setup", label: "Smart TV Setup", icon: Tv, category: "Device Setup" },
  { id: "bluetooth_pairing", label: "Bluetooth Pairing", icon: Wifi, category: "Device Setup" },

  // Cloud Storage
  { id: "icloud_storage", label: "iCloud", icon: Cloud, category: "Cloud Storage" },
  { id: "google_drive", label: "Google Drive", icon: Cloud, category: "Cloud Storage" },
  { id: "onedrive", label: "OneDrive", icon: Cloud, category: "Cloud Storage" },
  { id: "backup_issues", label: "Backup Issues", icon: Database, category: "Cloud Storage" },
  { id: "sync_problems", label: "Sync Problems", icon: Cloud, category: "Cloud Storage" }
];

// For quick lookup
export const skillLabels = skillCategories.reduce((acc, skill) => {
  acc[skill.id] = skill.label;
  return acc;
}, {});

// Group by category for UI display
export const skillsByCategory = skillCategories.reduce((acc, skill) => {
  if (!acc[skill.category]) {
    acc[skill.category] = [];
  }
  acc[skill.category].push(skill);
  return acc;
}, {});