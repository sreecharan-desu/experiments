import CleanPage from '@/components/layout/CleanPage';
import PortfolioPage from '@/app/visual/page';
import { getAllBlogs } from '@/lib/blogs';

export default async function Page(props: { searchParams: Promise<{ view?: string }> }) {
  const searchParams = await props.searchParams;
  const view = searchParams.view || process.env.VIEW;
  const blogs = getAllBlogs();

  if (view === 'clean') {
    return <CleanPage blogs={blogs} />;
  }

  return <PortfolioPage />;
}
