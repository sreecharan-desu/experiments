import ResumeClient from './ResumeClient';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'resume | sreecharan desu',
  description: 'full-stack engineer resume - systems, backend, and scalable architectures.',
  openGraph: {
    title: 'resume | sreecharan desu',
    description: 'full-stack engineer resume - systems, backend, and scalable architectures.',
    images: ['/og-resume.webp'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'resume | sreecharan desu',
    description: 'full-stack engineer resume - systems, backend, and scalable architectures.',
    images: ['/og-resume.webp'],
  },
};

export default async function ResumePage(props: { searchParams: Promise<{ view?: string }> }) {
  const searchParams = await props.searchParams;

  // For now lets default to visual view

  // if (view === 'clean') {
  //   return <ResumeClient view="clean" />;
  // }

  return <ResumeClient view="visual" />;
}
