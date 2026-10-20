/** Real posts only. The highlights row renders nothing while this list is empty. */
export type Post = { title: string; href: string; date: string; category: string; authors: { name: string; photo: string }[]; minutes: number };
export const posts: Post[] = [];
