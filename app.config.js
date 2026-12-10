module.exports = ({ config }) => {
    const baseUrl = process.env.CAMPUS_FIX_WEB_BASE_PATH;
    const projectId = process.env.CAMPUS_FIX_EAS_PROJECT_ID;
    const googleServicesFile = process.env.CAMPUS_FIX_GOOGLE_SERVICES_FILE;
    return {
        ...config,
        ...(baseUrl ? { experiments: { ...config.experiments, baseUrl } } : {}),
        ...(projectId ? { extra: { ...config.extra, eas: { ...config.extra?.eas, projectId } } } : {}),
        ...(googleServicesFile ? { android: { ...config.android, googleServicesFile } } : {}),
    };
};
