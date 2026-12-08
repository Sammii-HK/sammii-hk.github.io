import type { Metadata } from 'next';

const TITLE = 'Sammii Kellow: links';
const DESCRIPTION = 'Design engineer in London. Portfolio, design work, products, writing and ways to get in touch.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: 'website',
    url: 'https://sammii.dev/links',
  },
  twitter: {
    card: 'summary',
    title: TITLE,
    description: DESCRIPTION,
    creator: '@technicalyblond',
  },
};

export default function LinksLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
