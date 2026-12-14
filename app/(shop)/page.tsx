import { preloadQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import HomeView from "./HomeView";

export default async function HomePage() {
  const preloaded = await preloadQuery(api.home.get);
  return <HomeView preloaded={preloaded} />;
}
