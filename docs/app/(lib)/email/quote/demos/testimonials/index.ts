import { createEmailDemo } from '@/functions/createEmailDemo';
import { QuoteTestimonials } from './QuoteTestimonials';

export const DemoEmailQuoteTestimonials = createEmailDemo(import.meta.url, QuoteTestimonials, {
  name: 'Testimonials',
  slug: 'testimonials',
});
