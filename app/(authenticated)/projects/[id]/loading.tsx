import { ProjectDetailFallback } from "./(components)/project-detail-fallback";

// The page draws the same frame while its data loads, so the skeleton never changes shape mid-load
export default function Loading() {
    return <ProjectDetailFallback />;
}
