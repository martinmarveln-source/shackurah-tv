import Watch from '../../../components/Watch';
import { decodeId } from '../../../lib/iptv';

export default async function Page({ params, searchParams }) {
  const { id } = await params;
  const q = await searchParams;
  return (
    <Watch
      id={id}
      src={decodeId(id)}
      name={q.n || 'Channel'}
      logo={q.l || ''}
      cat={q.c || 'news'}
      sub={q.s || ''}
      cc={q.cc || ''}
      premium={q.p === '1'}
    />
  );
}
