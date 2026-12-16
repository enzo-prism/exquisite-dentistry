import React, { useRef, useState } from 'react';
import * as Accordion from '@radix-ui/react-accordion';
import { ArrowRight, CalendarDays, CreditCard, HeartPulse, LayoutGrid, Phone, Plus, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import PhoneLink from '@/components/PhoneLink';
import { OptimizedImage } from '@/components/seo';
import PageSEO from '@/components/seo/PageSEO';
import FAQStructuredData from '@/components/seo/FAQStructuredData';
import { PHONE_NUMBER_DISPLAY } from '@/constants/contact';
import { ROUTE_METADATA } from '@/constants/metadata';
import { SCHEDULE_CONSULTATION_PATH } from '@/constants/urls';
import { faqs, type FAQItem } from '@/data/faqs';
import { INSURANCE_PAGE_LINKS } from '@/data/insurance';
import '@fontsource/cormorant-garamond/latin-600.css';
import './FAQs.css';

const topics = [
  { id: 'visit', label: 'Your visit', short: 'Your visit', icon: CalendarDays },
  { id: 'costs', label: 'Costs & insurance', short: 'Costs', icon: CreditCard },
  { id: 'care', label: 'Treatment & care', short: 'Care', icon: HeartPulse },
] as const;
const filters = [{ id: 'all', label: 'All questions', short: 'All', icon: LayoutGrid }, ...topics] as const;
type Filter = typeof filters[number]['id'];

const fillerWords = new Set(['a', 'an', 'are', 'can', 'do', 'does', 'for', 'how', 'i', 'is', 'my', 'the', 'to', 'what', 'where', 'you', 'your']);

function normalize(text: string) {
  return text.toLowerCase()
    .replace(/x[ -]?ray/g, 'xray')
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// Match everyday spellings locally. Questions and their synonyms outrank mentions in an answer.
function searchQuestions(terms: string[]) {
  // Match word starts so "PPO" never matches "appointment".
  const matches = (text: string) => {
    const words = text.split(' ');
    return terms.every(term => words.some(word => word.startsWith(term)));
  };
  const direct: FAQItem[] = [];
  const related: FAQItem[] = [];
  for (const faq of faqs) {
    const title = normalize([faq.question, faq.keywords].join(' '));
    if (matches(title)) direct.push(faq);
    else if (matches(title + ' ' + normalize(faq.answer))) related.push(faq);
  }
  return [...direct, ...related];
}

function Answer({ answer }: Pick<FAQItem, 'answer'>) {
  return (
    <p className="whitespace-pre-line">
      {answer.split(PHONE_NUMBER_DISPLAY).map((part, index) => (
        <React.Fragment key={index}>
          {index > 0 && (
            <PhoneLink phoneNumber={PHONE_NUMBER_DISPLAY} analyticsSource="faq" className="underline underline-offset-4">
              {PHONE_NUMBER_DISPLAY}
            </PhoneLink>
          )}
          {part}
        </React.Fragment>
      ))}
    </p>
  );
}

function Help() {
  return (
    <aside className="faq-help">
      <OptimizedImage
        src="/lovable-uploads/office-tour.png"
        alt="Dr. Aguil welcoming a patient at the front desk"
        sizes="(min-width: 900px) 280px, (min-width: 600px) 35vw, 100vw"
        className="h-full w-full object-cover object-[center_35%]"
      />
      <div>
        <h2>Still have questions?</h2>
        <p>Talk to our team or book a time to meet Dr. Aguil.</p>
        <PhoneLink phoneNumber={PHONE_NUMBER_DISPLAY} analyticsSource="faq_contact">
          <Phone size={16} aria-hidden="true" /> {PHONE_NUMBER_DISPLAY}
        </PhoneLink>
        <Link to={SCHEDULE_CONSULTATION_PATH}>Book a consultation <ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
    </aside>
  );
}

export default function FAQs() {
  const meta = ROUTE_METADATA['/faqs'];
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const words = normalize(query).split(' ').filter(Boolean);
  const keywords = words.filter(word => !fillerWords.has(word));
  const terms = keywords.length ? keywords : words;
  const searching = terms.length > 0;
  const visible = searching
    ? searchQuestions(terms)
    : faqs.filter(faq => filter === 'all' || faq.category === filter);
  const sections = searching
    ? [{ id: 'results', label: 'Search results', items: visible }]
    : topics.map(topic => ({ ...topic, items: visible.filter(faq => faq.category === topic.id) }));

  function showTopic(topic: Filter) {
    setFilter(topic);
    setQuery('');
    // The topic controls stay available while reading longer answers.
    if (list.current && list.current.getBoundingClientRect().top < 136) {
      list.current.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }

  function revealAnswer(event: React.MouseEvent<HTMLButtonElement>) {
    const trigger = event.currentTarget;
    if (trigger.dataset.state === 'open') return;
    const { top, bottom } = trigger.getBoundingClientRect();
    if (top < 136 || bottom > window.innerHeight - 210) {
      // Let Radix mount the answer before scrolling a low or partially covered row.
      requestAnimationFrame(() => trigger.scrollIntoView({ block: 'start' }));
    }
  }

  function clearSearch() {
    setQuery('');
    input.current?.focus();
  }

  return (
    <div className="patient-faq">
      <PageSEO title={meta.title} description={meta.description} keywords={meta.keywords} path="/faqs" ogImage={meta.ogImage} />
      <FAQStructuredData faqs={faqs} about="Exquisite Dentistry services, insurance, and appointments" />
      <section className="faq-masthead">
        <OptimizedImage src="/lovable-uploads/exquisite-black-gold-hero.png" alt="" sizes="100vw" priority />
        <p>Patient FAQs</p>
        <h1><span className="sr-only">Dental FAQs. </span>How can we <em className="accent-serif">help?</em></h1>
        <form role="search" aria-label="Patient FAQs" onSubmit={event => {
          event.preventDefault();
          input.current?.blur();
          list.current?.scrollIntoView({ block: 'start' });
        }}>
          <Search aria-hidden="true" size={21} strokeWidth={1.8} />
          <input
            ref={input}
            type="search"
            aria-label="Search questions and answers"
            placeholder="Search questions and answers"
            autoComplete="off"
            enterKeyHint="search"
            value={query}
            onChange={event => {
              setFilter('all');
              setQuery(event.target.value);
            }}
            onKeyDown={event => {
              if (event.key === 'Escape') clearSearch();
            }}
          />
          {query && <button type="button" aria-label="Clear search field" onClick={clearSearch}><X size={19} /></button>}
        </form>
      </section>
      <div className="faq-layout">
        <nav aria-label="Filter questions by topic" className="faq-filters">
          <p>Browse by topic</p>
          {filters.map(({ id, label, short, icon: Icon }) => (
            <button type="button" key={id} aria-label={label} aria-pressed={!searching && filter === id}
              onClick={() => showTopic(id)}>
              <Icon size={19} strokeWidth={1.65} aria-hidden="true" />
              <span className="faq-short">{short}</span>
              <span className="faq-long">{label}</span>
              <span className="faq-count">{id === 'all' ? faqs.length : faqs.filter(f => f.category === id).length}</span>
            </button>
          ))}
        </nav>
        <div className="faq-list" ref={list}>
          <div role="status" className={searching ? 'faq-status' : 'sr-only'}>
            {visible.length} {visible.length === 1 ? 'question' : 'questions'}{searching && ' found'}
            {searching && <button type="button" onClick={clearSearch}>Clear search</button>}
          </div>
          {visible.length === 0 && (
            <div className="faq-empty">
              <h2>Let’s try another search</h2>
              <p>Try “parking”, “insurance” or “scans”, or call us at{' '}
                <PhoneLink phoneNumber={PHONE_NUMBER_DISPLAY} analyticsSource="faq_empty" className="underline">{PHONE_NUMBER_DISPLAY}</PhoneLink>.
              </p>
              <button type="button" onClick={() => showTopic('all')}>View all questions <ArrowRight size={16} /></button>
            </div>
          )}
          <Accordion.Root
            type="multiple"
            key={searching ? visible.map(item => item.question).join('|') : filter}
            defaultValue={visible.length && (searching || filter === 'all') ? [visible[0].question] : []}
          >
            {sections.map(({ id, label, items }) => {
              if (!items.length) return null;
              return (
                <section key={id} className="faq-topic">
                  <h2>{label}</h2>
                  {items.map(({ question, answer }) => (
                    <Accordion.Item key={question} value={question} className="faq-item-row">
                      <Accordion.Header asChild>
                        <h3>
                          <Accordion.Trigger className="faq-trigger" onClick={revealAnswer}>
                            {question}
                            <span aria-hidden="true"><Plus size={19} strokeWidth={1.65} /></span>
                          </Accordion.Trigger>
                        </h3>
                      </Accordion.Header>
                      <Accordion.Content className="faq-reply data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
                        <Answer answer={answer} />
                      </Accordion.Content>
                    </Accordion.Item>
                  ))}
                  {(id === 'costs' || (searching && items[0].category === 'costs')) && (
                    <div className="faq-links">
                      <Link to={INSURANCE_PAGE_LINKS.contact}>Verify benefits <ArrowRight size={15} /></Link>
                      <Link to={INSURANCE_PAGE_LINKS.insurance}>Insurance guide <ArrowRight size={15} /></Link>
                      <Link to={INSURANCE_PAGE_LINKS.paymentPlans}>Payment plans <ArrowRight size={15} /></Link>
                    </div>
                  )}
                </section>
              );
            })}
          </Accordion.Root>
        </div>
        <Help />
      </div>
    </div>
  );
}
