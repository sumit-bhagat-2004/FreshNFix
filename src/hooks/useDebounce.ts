import { useState, useEffect } from 'react';

/**
 * A custom hook to debounce a value.
 * @param value The value to debounce (e.g., the search query)
 * @param delay The delay in milliseconds to wait after the value has changed
 * @returns The debounced value
 */
export const useDebounce = <T>(value: T, delay: number): T => {
  // State to hold the debounced value
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    // Set up a timer to update the debounced value after the specified delay
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // This is the cleanup function:
    // If the 'value' changes again before the delay is over,
    // this will clear the previous timer, cancelling the update.
    return (): void => {
      clearTimeout(handler);
    };
  }, [value, delay]); // Only re-run the effect if value or delay changes

  return debouncedValue;
};
