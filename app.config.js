module.exports = ({ config }) => {
    const baseUrl = process.env.CAMPUS_FIX_WEB_BASE_PATH;
    const projectId = process.env.CAMPUS_FIX_EAS_PROJECT_ID;
    const googleServicesFile = process.env.CAMPUS_FIX_GOOGLE_SERVICES_FILE;
    const androidVersion = process.env.CAMPUS_FIX_ANDROID_VERSION;
    const androidVersionCode = process.env.CAMPUS_FIX_ANDROID_VERSION_CODE;
    return {
        ...config,
        ...(baseUrl ? { experiments: { ...config.experiments, baseUrl } } : {}),
        ...(projectId ? { extra: { ...config.extra, eas: { ...config.extra?.eas, projectId } } } : {}),
        android: {
            ...config.android,
            ...(googleServicesFile ? { googleServicesFile } : {}),
            ...(androidVersion ? { version: androidVersion } : {}),
            ...(androidVersionCode ? { versionCode: Number(androidVersionCode) } : {}),
        },
    };
};
