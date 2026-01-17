
import { AmazonProduct } from "../types";

/**
 * Mocking the Amazon SP-API.
 * In a production app, this would use OAuth and the LWA flow.
 */
export async function fetchAmazonProduct(asin: string): Promise<AmazonProduct> {
  // Simulate network latency
  await new Promise(resolve => setTimeout(resolve, 800));

  // Mock data generator for MVP purposes
  const mockData: Record<string, AmazonProduct> = {
    'B08XYZ123': {
      asin: 'B08XYZ123',
      title: 'Premium Organic Yak Cheese Dog Chews - Long Lasting Hard Treats for Aggressive Chewers',
      bulletPoints: [
        '100% Natural Himalayan ingredients',
        'Grain-free and Gluten-free',
        'Helps clean teeth and reduce plaque',
        'Hours of entertainment for your pup'
      ],
      description: 'Our Yak Cheese chews are sourced directly from the Himalayas. They provide a high-protein, low-fat alternative to traditional rawhide. Perfect for dogs of all sizes.',
      price: 24.99,
      inventory: 150,
      imageUrl: 'https://picsum.photos/400/400?random=1'
    },
    'B07ABC456': {
      asin: 'B07ABC456',
      title: 'Freeze-Dried Beef Liver Training Treats for Dogs - Single Ingredient High Protein',
      bulletPoints: [
        'Single ingredient: 100% Beef Liver',
        'No fillers or preservatives',
        'Highly palatable for picky eaters',
        'Made in the USA'
      ],
      description: 'The ultimate training treat. Our freeze-dried beef liver is nutrient-dense and delicious. It helps with focus during training sessions and is healthy for all life stages.',
      price: 18.50,
      inventory: 300,
      imageUrl: 'https://picsum.photos/400/400?random=2'
    }
  };

  if (mockData[asin]) return mockData[asin];

  // Generic fallback if ASIN not found in mocks
  return {
    asin,
    title: `Generic Amazon Product (${asin})`,
    bulletPoints: ['Quality product', 'Great value', 'Customer favorite'],
    description: 'Detailed product description fetched from Amazon product page.',
    price: 15.99,
    inventory: 50,
    imageUrl: 'https://picsum.photos/400/400?random=3'
  };
}
