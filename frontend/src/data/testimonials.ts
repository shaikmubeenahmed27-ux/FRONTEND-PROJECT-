import { Testimonial } from '../types';

/**
 * Clearly marked sample customer testimonials for layout & UX demonstration
 * until live verified customer reviews are collected.
 */
export const SAMPLE_TESTIMONIALS: Testimonial[] = [
  {
    id: 'test-1',
    customerName: 'Raghavendra Rao',
    city: 'Hyderabad',
    rating: 5,
    productPurchased: 'Nilambur Royal 3-Seater Teakwood Sofa (Sample Review)',
    review:
      'The wood grain and joinery on our living room sofa set are remarkable. MSP FURNITURES matched the upholstery tone to our walls and delivered a piece that feels built for generations.',
    isSample: true,
  },
  {
    id: 'test-2',
    customerName: 'Ananya Deshmukh',
    city: 'Pune',
    rating: 5,
    productPurchased: 'Custom 6-Seater Teak Dining Set (Sample Review)',
    review:
      'We wanted slightly narrower dining table proportions for our apartment. Their team guided us patiently on timber finish and chair ergonomics—the finished set looks timeless.',
    isSample: true,
  },
  {
    id: 'test-3',
    customerName: 'Imran Siddiqui',
    city: 'Bengaluru',
    rating: 5,
    productPurchased: 'Handcrafted Walnut Finish Takht (Sample Review)',
    review:
      'Our family lounge needed a traditional takht that did not feel bulky. The hand-rubbed walnut polish and crisp carving elevate the entire room.',
    isSample: true,
  },
  {
    id: 'test-4',
    customerName: 'Meera Krishnan',
    city: 'Chennai',
    rating: 5,
    productPurchased: 'Fluted 3-Door Teakwood Wardrobe (Sample Review)',
    review:
      'Solid hardware, zero creaking, and generous internal shelving customized to our bedroom layout. You can immediately feel the difference of genuine hardwood craftsmanship.',
    isSample: true,
  },
];
