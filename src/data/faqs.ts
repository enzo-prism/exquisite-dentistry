import { PHONE_NUMBER_DISPLAY } from '@/constants/contact';
import {
  INSURANCE_FAQ_SHORT_ANSWER,
  INSURANCE_FINANCING_FAQ_ANSWER,
} from '@/data/insurance';

export type FAQItem = {
  question: string;
  answer: string;
  category?: string;
};

export const faqs: FAQItem[] = [
  {
    question: "What Can I Expect During My Appointment?",
    answer:
      "You can always expect to be treated like a VIP. Our office looks, sounds, and smells like a day spa. You'll be warmly greeted and offered freshly-brewed coffee, water, or herbal tea as soon as you come through the door. Enjoy a soft blanket, neck pillow, and noise-canceling headphones as you relax in a comfortable treatment chair.\n\nWe value your time and get right to work for you. Dr. Aguil will patiently keep you informed and involved in your treatment."
  },
  {
    question: "What If I'm a New Patient?",
    answer:
      "Welcome! We're excited to see you! Please arrive 15 minutes early to complete paperwork for your first appointment. Or, you can complete our dental patient forms online and print or email them back to us to save time."
  },
  {
    question: "How Much Will My Treatment Cost?",
    answer:
      "Your cost depends on the treatment you choose. Ask us for an itemized estimate before you decide. We can walk you through the fee for each step, including any X-rays or scans, and explain what you may owe after insurance. Your plan determines the final amount it covers."
  },
  {
    question: "How Do I Know Which Treatments Are Optional?",
    answer:
      "Ask Dr. Aguil what each recommendation addresses, what needs attention first and what can wait. If you're considering a cosmetic change, we can discuss it separately so you can compare your options and their costs before deciding."
  },
  {
    question: "How Is a Panoramic X-Ray Different From a 3D Scan?",
    answer:
      "A panoramic X-ray shows your teeth and jaws in one flat image. A cone beam CT (CBCT) scan shows them in three dimensions. Our iTero scanner makes a digital impression of your teeth and bite, often replacing traditional impression trays for crowns and bridges.\n\nBefore imaging, ask which scan is planned, why it's recommended and what it costs. If you need a copy for another dentist, tell us which image or file format they requested."
  },
  {
    question: "Who Should I Call With Questions After Treatment?",
    answer:
      `Call Exquisite Dentistry at ${PHONE_NUMBER_DISPLAY}. Tell us when you came in and what you've noticed, such as a change in how your bite feels after a crown or filling. Our team can help you decide whether to schedule a follow-up visit.`
  },
  {
    question: "Is There Parking Nearby?",
    answer:
      "Yes, there is parking on-site at 6227 Wilshire Blvd, Los Angeles, CA 90048. It's not our parking lot and does charge a cash fee. Street parking in the neighborhoods surrounding our office is very limited, so please read street signs carefully if you decide to park there."
  },
  {
    question: "Is Exquisite Dentistry for Children & Adults?",
    answer:
      "Exquisite Dentistry is focused on caring for the treatment and comfort of adults. Though we would be happy to recommend a pediatric dental office for your children."
  },
  {
    question: "What Insurances Do You Accept?",
    answer: INSURANCE_FAQ_SHORT_ANSWER
  },
  {
    question: "What Types of Payment Do You Accept?",
    answer: "We accept payment in cash and credit cards."
  },
  {
    question: "Are Financing Options Available?",
    answer: INSURANCE_FINANCING_FAQ_ANSWER
  },
  {
    question: "What if I Can't Make it to My Appointment?",
    answer:
      "Please provide a notice within 48 hours to cancel or reschedule an appointment. Cancellations within 48 hours will be subject to a cancellation fee."
  }
];
