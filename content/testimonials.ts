/** Real customer quotes only. The section renders nothing while this list is empty. Never add placeholder quotes. */
export type Testimonial = { quote: string; name: string; title: string; company: string; photo: string };
export const testimonials: Testimonial[] = [];
