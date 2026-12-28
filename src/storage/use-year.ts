import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import type { Day } from './day.ts';
import { getFirstDay, getYear } from './days.ts';

type Loaded = { year: number; days: Day[]; firstDay: string | null };

/**
 * The year's photographed days, reloaded whenever the screen comes back.
 * `days` is null while loading. `firstDay` is the first photo of any year.
 */
export function useYear(year: number): { days: Day[] | null; firstDay: string | null } {
  const db = useSQLiteContext();
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useFocusEffect(
    useCallback(() => {
      let current = true;
      Promise.all([getYear(db, year), getFirstDay(db)])
        .then(([days, firstDay]) => {
          if (current) setLoaded({ year, days, firstDay });
        })
        .catch((error) => console.error('Could not load the year', error));
      return () => {
        current = false;
      };
    }, [db, year]),
  );

  return {
    days: loaded?.year === year ? loaded.days : null,
    firstDay: loaded?.firstDay ?? null,
  };
}
