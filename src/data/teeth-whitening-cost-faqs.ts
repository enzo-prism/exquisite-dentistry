import { getTreatmentCostAnswer } from './treatmentPricing';

export const TEETH_WHITENING_COST_FAQS = [
  {
    question: 'How much does professional teeth whitening cost in Los Angeles?',
    answer: getTreatmentCostAnswer('whitening'),
  },
  {
    question: 'Which costs more: in-office whitening or take-home trays?',
    answer:
      'In-office whitening generally costs more than a take-home kit because it uses professional chair time, stronger gel applied under supervision, and a sensitivity protocol during the visit. Take-home trays cost less and brighten more gradually. Which is the better value depends on your timeline and how your teeth respond to whitening.',
  },
  {
    question: 'Does insurance cover teeth whitening?',
    answer:
      'Almost never. Whitening is considered a cosmetic treatment, and PPO dental plans do not typically cover cosmetic care. It is still worth knowing what your plan does cover, since a cleaning or exam beforehand may be a covered service. We can help you review your benefits.',
  },
  {
    question: 'Why does professional whitening cost more than drugstore products?',
    answer:
      'The treatments are different. Professional whitening uses stronger gel than over-the-counter products, applied either under supervision in the office or in trays molded to your teeth, with sensitivity managed along the way. Over-the-counter strips and generic trays cost less and can help with mild surface stains, but they are not tailored to your teeth or monitored by a dentist.',
  },
  {
    question: 'Will whitening work on my crowns, veneers, or fillings?',
    answer:
      'No. Whitening gel changes the shade of natural enamel, but crowns, veneers, and tooth-colored fillings keep their original color. If you have visible restorations, we plan the shade carefully, sometimes whitening first and then matching or replacing a restoration afterward. This affects both the plan and the cost, and it is one of the most useful things to sort out at a consultation.',
  },
  {
    question: 'Are touch-ups an extra cost?',
    answer:
      'Results fade gradually with coffee, tea, red wine, and time, so most people eventually refresh their shade. Take-home trays make touch-ups straightforward, and we will tell you what maintenance gel costs and how often you are likely to want it before you start, so there are no surprises later.',
  },
];
