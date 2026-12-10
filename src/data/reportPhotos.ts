export async function persistReportPhotos(uris: readonly string[], _remote = false) {
    return { uris, discard: () => {} };
}
