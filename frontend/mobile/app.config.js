export default {
  expo: {
    name: "Medbooking",
    slug: "healthmate-mobile",
    version: "1.0.0",
    orientation: "portrait",
    userInterfaceStyle: "light",
    splash: {
      resizeMode: "contain",
      backgroundColor: "#2563eb"
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.healthmate.mobile"
    },
    android: {
      package: "com.healthmate.mobile"
    },
    web: {
      bundler: "metro"
    },
    extra: {
      apiUrl: 'http://localhost:5000/api'
    }
  }
};
