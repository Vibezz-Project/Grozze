import { StudioThemeStyle } from '@/features/distributors';

/** Every studio page (home, movie, article) wears the studio's theme. */
export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <>
      <StudioThemeStyle slug={slug} />
      {children}
    </>
  );
}
