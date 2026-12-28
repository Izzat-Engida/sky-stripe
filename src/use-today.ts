import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState } from 'react-native';

import { dayKey } from '@/dates';

/** Today's date as text. Stays right when the app is left open overnight. */
export function useToday(): string {
  const [today, setToday] = useState(() => dayKey(new Date()));

  useFocusEffect(
    useCallback(() => {
      const update = () => setToday(dayKey(new Date()));
      update();
      const listener = AppState.addEventListener('change', (state) => {
        if (state === 'active') update();
      });
      return () => listener.remove();
    }, []),
  );

  return today;
}
