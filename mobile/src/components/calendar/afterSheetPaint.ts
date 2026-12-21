/** Give the day-sheet shell a paint before running synchronous detail calculations. */
export function afterSheetPaint(
  work: () => void,
  request: (callback: () => void) => number = requestAnimationFrame,
  cancel: (id: number) => void = cancelAnimationFrame,
) {
  let stopped = false;
  let second: number | undefined;
  const first = request(() => {
    if (stopped) return;
    second = request(() => {
      if (!stopped) work();
    });
  });
  return () => {
    stopped = true;
    cancel(first);
    if (second !== undefined) cancel(second);
  };
}
