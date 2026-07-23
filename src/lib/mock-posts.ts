export const MOCK_POSTS_API_URL =
  "https://6a50f328c576c846dcba0a09.mockapi.io/api/vi/posts";

export interface MockPost {
  id: string;
  createdAt: string;
  name: string;
  avatar: string;
  posts: string;
  title: string;
  image: string;
  views: number;
}

export async function getMockPosts(): Promise<MockPost[]> {
  const response = await fetch(MOCK_POSTS_API_URL, {
    next: { revalidate: 60 },
  });

  if (!response.ok) {
    throw new Error(`Failed to load mock posts: ${response.status}`);
  }

  const posts = await response.json();
  return posts.map((post: any) => ({
    ...post,
    views: post.views ?? Math.floor(Math.random() * 450) + 50,
  }));
}

export async function getMockPostById(id: string): Promise<MockPost | null> {
  const posts = await getMockPosts();
  return posts.find((post) => post.id === id) ?? null;
}