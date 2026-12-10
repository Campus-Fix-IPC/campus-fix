export async function persistReportPhotos(uris: readonly string[]) {
    return { uris, discard: () => {} };
}
