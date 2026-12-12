import { getTreatmentCostAnswer } from './treatmentPricing';

export const INVISALIGN_COST_FAQS = [
  {
    question: 'How much does Invisalign cost in Los Angeles?',
    answer: getTreatmentCostAnswer('invisalign'),
  },
  {
    question: 'What makes one Invisalign case cost more than another?',
    answer:
      'Mostly complexity and length. More movement means more aligner stages, more monitoring, and a longer treatment window. Cases that need attachments, tooth reshaping between teeth, or refinement rounds at the end also involve more work than simple alignment.',
  },
  {
    question: 'Are retainers included in the price?',
    answer:
      'That varies by office, which is one reason quotes are hard to compare. Retainers keep your result stable after treatment, so they are a real part of the plan rather than an extra. Ask any office you visit whether retainers and refinements are included, and we will spell out both in your written estimate.',
  },
  {
    question: 'Does dental insurance cover Invisalign?',
    answer:
      'Some PPO plans include an orthodontic benefit that can apply to Invisalign, usually up to a lifetime orthodontic maximum that is separate from your annual dental maximum. Some plans limit the benefit to dependents or exclude adult orthodontics. We can help verify what your plan includes before you decide anything.',
  },
  {
    question: 'Is Invisalign priced differently than mail-order aligners?',
    answer:
      'Generally yes, because the treatment is different. Invisalign at a dental office includes an exam, a 3D scan, a dentist reviewing and adjusting the plan, in-person checks, and refinements if teeth move off track. Mail-order products remove most of that oversight, which is why they can cost less. Whether that trade-off is sensible depends on your case, and we are happy to give you an honest read on it.',
  },
  {
    question: 'Can I pay for Invisalign monthly?',
    answer:
      'Yes. We work with Cherry, which lets you review monthly payment options and check whether you pre-qualify without affecting your credit score. You can explore it on our payment plans page before or after your consultation, and financing is always optional.',
  },
];
