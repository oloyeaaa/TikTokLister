
export interface AmazonProduct {
  asin: string;
  title: string;
  bulletPoints: string[];
  description: string;
  price: number;
  inventory: number;
  imageUrl: string;
}

export interface TikTokListing {
  asin: string;
  title: string;
  description: string;
  price: number;
  hashtags: string[];
  compliancePassed: boolean;
  warnings: string[];
  finalContent: string;
}

export interface AppState {
  asins: string[];
  products: AmazonProduct[];
  transformedListings: Record<string, TikTokListing>;
  isDryRun: boolean;
  isProcessing: boolean;
  logs: string[];
}

export interface Credentials {
  amazonId: string;
  amazonSecret: string;
  tiktokId: string;
  tiktokSecret: string;
}
