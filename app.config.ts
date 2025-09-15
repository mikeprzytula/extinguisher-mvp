import 'dotenv/config';

export default {
  expo: {
    name: "extinguisher-mvp",
    slug: "extinguisher-mvp",
    scheme: "extinguishermvp",
    version: "1.0.0",
    orientation: "portrait",
    userInterfaceStyle: "light",
    ios: {
      infoPlist: {
        NSCameraUsageDescription: "This app uses the camera to capture inspection photos",
        NSLocationWhenInUseUsageDescription: "This app uses your location for inspection audit trail"
      }
    },
    android: {
      permissions: ["CAMERA", "ACCESS_FINE_LOCATION"]
    },
    extra: {
      EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
      EXPO_PUBLIC_SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    }
  }
};
