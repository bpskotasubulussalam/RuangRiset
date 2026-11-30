import { Link, useParams, useSearchParams } from 'react-router-dom';
import { FlaskConical } from 'lucide-react';
import { simById } from '@risetku/sim';
import { Button, EmptyState } from '@/components/ui';
import { SimShell } from './SimShell';

export default function SimPage() {
  const { simId } = useParams();
  const [search] = useSearchParams();
  const sim = simById(simId ?? '');

  if (!sim) {
    return (
      <EmptyState
        icon={<FlaskConical size={26} />}
        title="Simulasi tidak ditemukan"
        desc="Tautan tidak valid. Kembali ke daftar Simulasi Statistik."
        action={<Link to="/playground"><Button>Ke Simulasi Statistik</Button></Link>}
      />
    );
  }

  return <SimShell key={sim.id} sim={sim} fromActivity={search.get('from')} />;
}