import { useEffect, useState } from 'react';
import { apiRequest, type ApiModule, type ApiVideo } from './api';
import { LEARNING_MODULES, LEARNING_VIDEOS } from '@/features/resources/resourceData';

export function useLearningResources() {
  const [videos, setVideos] = useState<ApiVideo[]>(LEARNING_VIDEOS);
  const [modules, setModules] = useState<ApiModule[]>(LEARNING_MODULES);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void apiRequest<{ videos: ApiVideo[]; modules: ApiModule[] }>('/api/resources')
      .then((result) => {
        if (!cancelled) { setVideos(result.videos); setModules(result.modules); }
      })
      .catch(() => {
        // Katalog statis tetap menjadi fallback saat server lokal belum aktif.
      })
      .finally(() => { if (!cancelled) setLoaded(true); });
    return () => { cancelled = true; };
  }, []);

  return { videos, modules, loaded };
}
