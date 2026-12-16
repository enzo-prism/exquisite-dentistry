import { PHONE_NUMBER_DISPLAY } from '@/constants/contact';
import { INSURANCE_FAQ_SHORT_ANSWER, INSURANCE_FINANCING_FAQ_ANSWER } from '@/data/insurance';

export type FAQItem = {
  question: string;
  answer: string;
  category: 'visit' | 'costs' | 'care';
  keywords?: string;
};

export const faqs: FAQItem[] = [
  {
    category: 'visit',
    question: 'How do I prepare for my first visit?',
    answer: 'Please arrive 15 minutes early to fill out your new patient forms. You can also complete them online ahead of time and bring a printed copy or email them to us.',
    keywords: 'new patient intake paperwork',
  },
  {
    category: 'visit',
    question: 'What can I expect at my appointment?',
    answer: 'Our team will welcome you with coffee, water or herbal tea. Ask for a soft blanket, neck pillow or noise-canceling headphones to help you settle in. Dr. Aguil will explain each step and make time for your questions.',
    keywords: 'comfort nervous anxiety anxious',
  },
  {
    category: 'visit',
    question: 'Where can I park?',
    answer: 'The building at 6227 Wilshire Blvd has a paid parking lot. Please bring cash for the parking fee. Street parking is limited, so check the posted signs if you park nearby.',
    keywords: 'directions location address parking find',
  },
  {
    category: 'visit',
    question: 'Do you see children?',
    answer: 'We focus on dental care for adults. If you’re looking for a dentist for your child, we’d be happy to recommend a pediatric dental office.',
    keywords: 'kids family',
  },
  {
    category: 'visit',
    question: 'What if I need to reschedule or cancel?',
    answer: `Call us at ${PHONE_NUMBER_DISPLAY} as soon as your plans change. A cancellation fee applies if you cancel within 48 hours of your appointment.`,
    keywords: 'change appointment cancellation policy',
  },
  {
    category: 'costs',
    question: 'How much will my treatment cost?',
    answer: 'Your cost depends on the treatment you choose. Ask us for an itemized estimate before you decide. We can walk you through the fee for each step, including any X-rays or scans, and explain what you may owe after insurance. Your plan determines the final amount it covers.',
    keywords: 'price pricing bill charges quote fees costs',
  },
  {
    category: 'costs',
    question: 'Do you accept my dental insurance?',
    answer: INSURANCE_FAQ_SHORT_ANSWER,
    keywords: 'ppo coverage benefits insurer take accepted plans',
  },
  {
    category: 'costs',
    question: 'Which payment methods do you accept?',
    answer: 'We accept cash and credit cards.',
  },
  {
    category: 'costs',
    question: 'Can I finance my treatment?',
    answer: INSURANCE_FINANCING_FAQ_ANSWER,
    keywords: 'payment plans installments pay over time',
  },
  {
    category: 'care',
    question: 'How do I know which treatments are optional?',
    answer: "Ask Dr. Aguil what each recommendation addresses, what needs attention first and what can wait. If you're considering a cosmetic change, we can discuss it separately so you can compare your options and their costs before deciding.",
    keywords: 'necessary choices options',
  },
  {
    category: 'care',
    question: 'How is a panoramic X-ray different from a 3D scan?',
    answer: "A panoramic X-ray shows your teeth and jaws in one flat image. A cone beam CT (CBCT) scan shows them in three dimensions. Our iTero scanner makes a digital impression of your teeth and bite, often replacing traditional impression trays for crowns and bridges.\n\nBefore imaging, ask which scan is planned, why it's recommended and what it costs. If you need a copy for another dentist, tell us which image or file format they requested.",
    keywords: 'imaging scans x-rays records 3-d CBCT iTero',
  },
  {
    category: 'care',
    question: 'Who should I call with questions after treatment?',
    answer: `Call Exquisite Dentistry at ${PHONE_NUMBER_DISPLAY}. Tell us when you came in and what you've noticed, such as a change in how your bite feels after a crown or filling. Our team can help you decide whether to schedule a follow-up visit.`,
    keywords: 'aftercare recovery follow up followup',
  },
];
