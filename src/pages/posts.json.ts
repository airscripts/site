import { posts } from "../lib/posts";

/** The list as it is online. The next build uses it when one of the sources does not answer. */
export const GET = () => Response.json(posts);
