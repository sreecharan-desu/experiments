export default function BlogsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: 'body { background-color: #191919 !important; }' }} />
      {children}
    </>
  );
}
