import { HomeLanding } from "@/components/home-landing";

export const revalidate = 120;

export default async function HomePage() {
  return <HomeLanding />;
}

