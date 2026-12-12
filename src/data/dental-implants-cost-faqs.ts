import { getTreatmentCostAnswer } from './treatmentPricing';

export const DENTAL_IMPLANTS_COST_FAQS = [
  {
    question: 'How much do dental implants cost in Los Angeles?',
    answer: getTreatmentCostAnswer('dentalImplants'),
  },
  {
    question: 'Why do implant quotes from different offices look so different?',
    answer:
      'They often cover different things. Some quotes list only the implant post, while others include the abutment, the crown, imaging, and follow-up visits. Before comparing totals, check what each quote actually includes line by line. We itemize our estimates so you can see exactly what is covered.',
  },
  {
    question: 'Does dental insurance cover implants?',
    answer:
      'It depends on your plan. Some PPO plans exclude implants, while others contribute toward parts of treatment, such as the crown, an extraction, or imaging. Annual maximums also limit what a plan pays in a given year. We can help verify your benefits and submit documentation before you commit to anything.',
  },
  {
    question: 'Is a dental bridge cheaper than an implant?',
    answer:
      'A bridge often costs less up front, but the two options have different long-term trade-offs. A bridge relies on the neighboring teeth for support, while an implant stands on its own and helps preserve the bone underneath. Which one makes more sense depends on your bite, the health of the adjacent teeth, and how you weigh upfront cost against long-term maintenance. We can walk you through both at a consultation.',
  },
  {
    question: 'What makes the cost higher for some patients?',
    answer:
      'The most common reasons are foundation work and scope. If the site needs bone grafting, a sinus lift, or an extraction first, those steps are priced in addition to the implant itself. Replacing several teeth, choosing an implant-supported bridge or full-arch plan, and adding sedation for comfort also increase the total.',
  },
  {
    question: 'Can I pay for dental implants over time?',
    answer:
      'Yes. We work with Cherry, which lets you review monthly payment options and check whether you pre-qualify without affecting your credit score. You can explore it on our payment plans page before or after your consultation, and financing is always optional.',
  },
];
