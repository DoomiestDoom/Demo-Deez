// The encoder has already finished when the user taps Share. Keep the
// chooser on the same user activation and offer only the credited PNG.
export async function sharePostcard(file: File, api: Pick<Navigator, 'share' | 'canShare'> = navigator) {
  const data = { files: [file] };
  try {
    if (!api.share || !api.canShare?.(data)) return 'unsupported';
    await api.share(data);
    return 'opened';
  } catch (error) {
    return error instanceof Error && error.name === 'AbortError' ? 'cancelled' : 'failed';
  }
}
