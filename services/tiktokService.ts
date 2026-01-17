
import { TikTokListing } from "../types";

export async function publishToTikTok(listing: TikTokListing): Promise<{ success: boolean; message: string }> {
  // Simulate network latency
  await new Promise(resolve => setTimeout(resolve, 1500));

  // In a real scenario, we'd use the TikTok Shop Partner API
  const isSuccess = Math.random() > 0.05; // 95% success rate for simulation

  if (isSuccess) {
    return {
      success: true,
      message: `Successfully published "${listing.title}" to TikTok Shop.`
    };
  } else {
    return {
      success: false,
      message: `Failed to publish "${listing.title}". TikTok API returned Error 400: Invalid Category.`
    };
  }
}
