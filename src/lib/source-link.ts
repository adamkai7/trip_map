const REPOSITORY = "adamkai7/trip_map";

/**
 * The download of the exact source this deployment was built from (AGPL-3.0).
 * The values come from Vercel's system environment variables.
 */
export function sourceUrl(env: Record<string, string | undefined> = process.env): string {
  const owner = env.VERCEL_GIT_REPO_OWNER;
  const slug = env.VERCEL_GIT_REPO_SLUG;
  const repository = owner && slug ? `${owner}/${slug}` : REPOSITORY;
  const commit = env.VERCEL_GIT_COMMIT_SHA;
  return commit
    ? `https://github.com/${repository}/archive/${commit}.tar.gz`
    : `https://github.com/${repository}`;
}
