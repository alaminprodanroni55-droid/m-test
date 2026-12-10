// hooks/useDebounce.ts
// Provides a debounced version of a value that only updates after a specified
// delay. Useful for reducing the frequency of expensive operations like API
// calls in response to rapid user input (e.g., search fields, scroll events).

import { useState, useEffect } from "react";

export function useDebounce<T>(value: T, delay: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    // Set a timer to update the debounced value after the specified delay.
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // Clear the timer if the value or delay changes before the timeout completes.
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}
