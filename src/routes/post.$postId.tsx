import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FeedPostCard } from "@/components/feed-post-card";
import { CREATOR_HUB_URL, Layout, pageMeta } from "@/components/marketplace";
import { getPublicPostDetail } from "@/services/social-feed-api";

export const Route = createFileRoute("/post/$postId")({
  loader: async ({ params }) => {
    const post = await getPublicPostDetail(params.postId);
    if (!post) throw notFound();
    return post;
  },
  head: ({ loaderData }) =>
    pageMeta(
      loaderData
        ? `${loaderData.author.display_name} on Influencers.com`
        : "Post not found — Influencers.com",
      loaderData?.caption || "Creator × Brand showcase post on Influencers.com.",
    ),
  component: SinglePostPage,
  notFoundComponent: () => (
    <Layout>
      <div className="page-shell grid min-h-[60vh] place-items-center text-center">
        <div>
          <h1 className="font-display text-4xl font-bold">Post not found</h1>
          <Button className="mt-6" asChild>
            <Link to="/feed">Back to Explore Feed</Link>
          </Button>
        </div>
      </div>
    </Layout>
  ),
});

function SinglePostPage() {
  const post = Route.useLoaderData();

  return (
    <Layout>
      <section className="page-shell py-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" asChild>
            <Link to="/feed">
              <ArrowLeft className="size-4" /> Back to Explore Feed
            </Link>
          </Button>

          <Button asChild>
            <a href={`${CREATOR_HUB_URL}/portfolio`} target="_blank" rel="noreferrer">
              Publish Your Own Collab Post
            </a>
          </Button>
        </div>

        <div className="mx-auto max-w-lg">
          <FeedPostCard post={post} />
        </div>
      </section>
    </Layout>
  );
}
