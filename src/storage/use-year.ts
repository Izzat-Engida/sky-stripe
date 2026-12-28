import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import type { Day } from './day.ts';
import { getYear } from './days.ts';

/** The year's photographed days, reloaded whenever the screen comes back. Null while loading. */
export function useYear(year: number): Day[] | null {
  const db = useSQLiteContext();
  const [days, setDays] = useState<Day[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      let current = true;
      getYear(db, year)
        .then((loaded) => {
          if (current) setDays(loaded);
        })
        .catch((error) => console.error('Could not load the year', error));
      return () => {
        current = false;
      };
    }, [db, year]),
  );

  return days;
}
