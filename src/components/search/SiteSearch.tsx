import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, FileText, MapPin, Search, Sparkles, Phone, X } from "lucide-react";
import { Command as CommandPrimitive } from "cmdk";

import { Command, CommandGroup, CommandItem, CommandList, CommandSeparator } from "@/components/ui/command";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { cn } from "@/lib/utils";
import { normalizeInternalHref } from "@/utils/normalizeInternalHref";
import { PHONE_NUMBER_DISPLAY, PHONE_NUMBER_E164 } from "@/constants/contact";
import { SCHEDULE_CONSULTATION_PATH } from "@/constants/urls";
import {
  trackContactMethodClick,
  trackConsultationIntent,
  trackSiteSearchActionSelected,
  trackSiteSearchNoResults,
  trackSiteSearchResultSelected,
} from "@/utils/vercelAnalytics";

type SearchItemType = "page" | "service" | "location" | "blog";

interface SearchIndexItem {
  id: string;
  type: SearchItemType;
  title: string;
  href: string;
  description?: string;
  h1?: string;
  keywords?: string[];
}

interface SearchIndexFile {
  version: number;
  items: SearchIndexItem[];
}

interface SiteSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  restoreFocus: () => void;
}

const SEARCH_INDEX_URL = "/search-index.json";
const DESKTOP_MEDIA_QUERY = "(min-width: 1024px)";

const isIOS = (): boolean => {
  if (typeof navigator === "undefined") return false;
  return (
    /iPad|iPhone|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
};

const POPULAR_HREFS = [
  "/dental-implants/",
  "/veneers/",
  "/beverly-hills-dentist/",
  "/smile-gallery/",
  "/schedule-consultation/",
];

const getTypeLabel = (type: SearchItemType): string => {
  switch (type) {
    case "service":
      return "Services";
    case "location":
      return "Locations";
    case "blog":
      return "Blog";
    default:
      return "Pages";
  }
};

const getTypeIcon = (type: SearchItemType) => {
  switch (type) {
    case "service":
      return Sparkles;
    case "location":
      return MapPin;
    case "blog":
      return FileText;
    default:
      return Search;
  }
};

const TOKEN_SYNONYMS: Record<string, string[]> = {
  client: ["patient", "patients"],
  clients: ["patient", "patients"],
  patient: ["client", "clients"],
  patients: ["client", "clients"],
};

const normalizeForSearch = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const stemToken = (token: string): string => {
  if (token.length <= 3) return token;
  if (token.endsWith("ies") && token.length > 4) return `${token.slice(0, -3)}y`;
  if (token.endsWith("es") && token.length > 4) return token.slice(0, -2);
  if (token.endsWith("s") && token.length > 3) return token.slice(0, -1);
  return token;
};

const getTokenForms = (token: string): string[] => {
  const normalized = token.trim().toLowerCase();
  const stemmed = stemToken(normalized);
  const forms = new Set<string>([normalized, stemmed]);

  if (stemmed.length > 2) {
    if (stemmed.endsWith("y")) forms.add(`${stemmed.slice(0, -1)}ies`);
    else forms.add(`${stemmed}s`);
  }

  return Array.from(forms).filter(Boolean);
};

const getTokenVariants = (token: string): string[] => {
  const normalized = token.trim().toLowerCase();
  const synonyms = TOKEN_SYNONYMS[normalized] ?? [];
  const variants = new Set<string>();

  [normalized, ...synonyms].forEach((candidate) => {
    getTokenForms(candidate).forEach((form) => variants.add(form));
  });

  return Array.from(variants);
};

const tokenize = (value: string): string[] =>
  normalizeForSearch(value)
    .split(/\s+/)
    .filter(Boolean);

const getRequiredMatches = (tokenCount: number): number => {
  if (tokenCount <= 2) return tokenCount;
  if (tokenCount <= 5) return tokenCount - 1;
  return tokenCount - 2;
};

const scoreItem = (item: SearchIndexItem, tokens: string[], queryPhrase: string): number | null => {
  const title = normalizeForSearch(item.title);
  const h1 = normalizeForSearch(item.h1 ?? "");
  const description = normalizeForSearch(item.description ?? "");
  const keywords = normalizeForSearch((item.keywords ?? []).join(" "));
  const href = normalizeForSearch(item.href);

  let score = href === queryPhrase ? 30 : 0;
  let matchedTokens = 0;
  const requiredMatches = getRequiredMatches(tokens.length);

  for (const token of tokens) {
    const variants = getTokenVariants(token);

    const titleVariant = variants.find((variant) => title.includes(variant));
    if (titleVariant) {
      score += title.startsWith(titleVariant) ? 12 : 10;
      matchedTokens += 1;
      continue;
    }

    const h1Variant = variants.find((variant) => h1.includes(variant));
    if (h1Variant) {
      score += h1.startsWith(h1Variant) ? 9 : 7;
      matchedTokens += 1;
      continue;
    }

    if (variants.some((variant) => keywords.includes(variant))) {
      score += 6;
      matchedTokens += 1;
      continue;
    }

    if (variants.some((variant) => description.includes(variant))) {
      score += 3;
      matchedTokens += 1;
      continue;
    }

    if (variants.some((variant) => href.includes(variant))) {
      score += 1;
      matchedTokens += 1;
      continue;
    }
  }

  if (matchedTokens < requiredMatches) return null;

  if (queryPhrase) {
    if (h1.includes(queryPhrase)) score += 12;
    else if (title.includes(queryPhrase)) score += 10;
  }

  return score;
};

const resolveHref = (href: string): { href: string; isExternal: boolean } => {
  if (/^(https?:)?\/\//i.test(href)) return { href, isExternal: true };
  if (/^(mailto|tel):/i.test(href)) return { href, isExternal: true };
  return { href: normalizeInternalHref(href), isExternal: false };
};

const SiteSearch: React.FC<SiteSearchProps> = ({ open, onOpenChange, restoreFocus }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [selectedOption, setSelectedOption] = useState("");
  const [searchIndex, setSearchIndex] = useState<SearchIndexFile | null>(null);
  const [isLoadingIndex, setIsLoadingIndex] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window === "undefined") return true;
    return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
  });
  const listRef = useRef<HTMLDivElement>(null);
  const navigating = useRef(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastNoResultsQueryRef = useRef("");

  const focusSearchInput = () => {
    const input = inputRef.current;
    if (!input) return;

    if (typeof window === "undefined") return;

    // iOS Safari can scroll fixed-layer UIs off-screen when focusing programmatically.
    // Mirror Vaul's mobile Safari workaround to keep the viewport stable.
    if (isIOS()) {
      input.style.transform = "translateY(-2000px)";
      input.focus();
      window.requestAnimationFrame(() => {
        input.style.transform = "";
      });
      return;
    }

    input.focus();
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mediaQuery = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const update = () => setIsDesktop(mediaQuery.matches);

    update();

    if (typeof mediaQuery.addEventListener === "function") {
      mediaQuery.addEventListener("change", update);
      return () => mediaQuery.removeEventListener("change", update);
    }

    mediaQuery.addListener(update);
    return () => mediaQuery.removeListener(update);
  }, []);

  useEffect(() => {
    if (!open) return;
    navigating.current = false;
    setQuery("");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (searchIndex) return;

    const controller = new AbortController();
    setIsLoadingIndex(true);
    setLoadFailed(false);

    fetch(SEARCH_INDEX_URL, { signal: controller.signal, cache: import.meta.env.DEV ? "no-store" : "no-cache" })
      .then((response) => {
        if (!response.ok) throw new Error(`Search index request failed: ${response.status}`);
        return response.json() as Promise<SearchIndexFile>;
      })
      .then((data) => {
        if (!controller.signal.aborted) setSearchIndex(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadFailed(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingIndex(false);
      });

    return () => controller.abort();
  }, [open, searchIndex, attempt]);

  const actions = useMemo(() => {
    return [
      {
        id: "action:schedule-consultation",
        title: "Schedule Consultation",
        description: "Book online in under a minute",
        href: SCHEDULE_CONSULTATION_PATH,
        icon: CalendarDays,
      },
      {
        id: "action:call",
        title: `Call ${PHONE_NUMBER_DISPLAY}`,
        description: "Speak with our concierge team",
        href: `tel:${PHONE_NUMBER_E164}`,
        icon: Phone,
      },
    ];
  }, []);

  const groupedResults = useMemo(() => {
    const items = searchIndex?.items ?? [];
    const tokens = tokenize(query);
    const queryPhrase = tokens.join(" ");

    if (tokens.length === 0) {
      const popular = POPULAR_HREFS.map((href) => {
        const match = items.find((item) => normalizeInternalHref(item.href) === href);
        return match ?? null;
      }).filter(Boolean) as SearchIndexItem[];

      return {
        popular,
        groups: new Map<SearchItemType, SearchIndexItem[]>(),
        totalMatches: popular.length,
      };
    }

    const matches = items
      .map((item) => {
        const score = scoreItem(item, tokens, queryPhrase);
        return score === null ? null : { item, score };
      })
      .filter(Boolean) as Array<{ item: SearchIndexItem; score: number }>;

    matches.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title, "en", { sensitivity: "base" }));

    const groups = new Map<SearchItemType, SearchIndexItem[]>();
    matches.forEach(({ item }) => {
      const list = groups.get(item.type) ?? [];
      if (list.length >= 8) return;
      list.push(item);
      groups.set(item.type, list);
    });

    const totalMatches = matches.length;

    return { popular: [] as SearchIndexItem[], groups, totalMatches };
  }, [query, searchIndex]);

  useEffect(() => {
    const normalizedQuery = normalizeForSearch(query);

    if (!open || !searchIndex || !normalizedQuery || groupedResults.totalMatches !== 0) return;
    if (lastNoResultsQueryRef.current === normalizedQuery) return;

    const timeoutId = window.setTimeout(() => {
      lastNoResultsQueryRef.current = normalizedQuery;
      trackSiteSearchNoResults({
        queryLength: query.trim().length,
        tokenCount: tokenize(query).length,
      });
    }, 700);

    return () => window.clearTimeout(timeoutId);
  }, [groupedResults.totalMatches, searchIndex, open, query]);

  // Actions can mount before the index. Reset the list after cmdk reconciles
  // its selection so the first match is visible after typing or a retry.
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      const list = listRef.current;
      const first = list?.querySelector<HTMLElement>('[role="option"]');
      if (first?.dataset.value) setSelectedOption(first.dataset.value);
      list?.scrollTo({ top: 0, behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [open, query, searchIndex]);

  const returnFocus = (event: Event) => {
    event.preventDefault();
    if (!navigating.current) restoreFocus();
  };

  const openResult = (href: string) => {
    const resolved = resolveHref(href);
    navigating.current = true;
    onOpenChange(false);

    if (resolved.isExternal) {
      window.location.href = resolved.href;
      return;
    }

    navigate(resolved.href);
  };

  const getSearchTrackingContext = () => {
    const trimmedQuery = query.trim();
    return {
      queryLength: trimmedQuery.length,
      tokenCount: tokenize(trimmedQuery).length,
      resultCount: groupedResults.totalMatches,
    };
  };

  const openSearchResult = (item: SearchIndexItem) => {
    trackSiteSearchResultSelected({
      ...getSearchTrackingContext(),
      resultType: item.type,
      destination: item.href,
    });
    openResult(item.href);
  };

  const openSearchAction = (action: { id: string; title: string; href: string }) => {
    const actionName = action.id.replace(/^action:/, "");
    const trimmedQuery = query.trim();

    trackSiteSearchActionSelected({
      action: actionName,
      queryLength: trimmedQuery.length,
    });

    if (action.href === SCHEDULE_CONSULTATION_PATH) {
      trackConsultationIntent({
        source: "site_search_action",
        ctaText: action.title,
        destination: action.href,
      });
    } else if (action.href.startsWith("tel:")) {
      trackContactMethodClick({
        method: "phone",
        source: "site_search_action",
        destination: action.href,
      });
    }

    openResult(action.href);
  };

  const commandContent = (
    <Command
      value={selectedOption}
      onValueChange={setSelectedOption}
      label="Search the site"
      shouldFilter={false}
      className={cn(
        "bg-black text-white",
        "[&_[cmdk-group-heading]]:text-white/70",
      )}
    >
      <div className="px-4 pt-4 pb-2">
        <div
          className={cn(
            "flex items-center gap-3 rounded-2xl border border-white/15 bg-white/5 px-4",
            "transition-colors duration-200 hover:border-white/25",
            "focus-within:border-gold/60 focus-within:ring-2 focus-within:ring-gold/30 focus-within:ring-inset",
          )}
        >
          <Search className="h-4 w-4 shrink-0 text-white/60" aria-hidden="true" />
          <CommandPrimitive.Input
            ref={inputRef}
            autoFocus={isDesktop}
            placeholder="Search services, locations, pages, or blog posts…"
            value={query}
            onValueChange={setQuery}
            className="flex h-12 w-full bg-transparent py-3 text-base text-white outline-none placeholder:text-white/50 lg:text-sm"
          />
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className={cn(
              "inline-flex h-9 w-9 items-center justify-center rounded-full text-white/70 transition-colors",
              "hover:bg-white/10 hover:text-white",
              "focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/50",
            )}
            aria-label="Close search"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <CommandList
        ref={listRef}
        className={cn(
          isDesktop ? "max-h-[min(420px,60dvh)]" : "flex-1 min-h-0 max-h-none"
        )}
      >
        {isLoadingIndex ? (
          <div className="px-4 py-8 text-center text-sm text-white/70">Loading search…</div>
        ) : null}

        {loadFailed && (
          <div className="px-4 py-4 text-center text-sm">
            <p role="status">Search results couldn’t load.</p>
            <button type="button" className="min-h-11 px-4 text-gold underline" onClick={() => setAttempt((value) => value + 1)}>
              Retry search
            </button>
          </div>
        )}

        {searchIndex && groupedResults.totalMatches === 0 && query.trim() ? (
          <div className="px-4 py-8 text-center text-sm text-white/70">No results found.</div>
        ) : null}

        {groupedResults.popular.length ? (
          <>
            <CommandGroup heading="Popular">
              {groupedResults.popular.map((item) => (
                <SearchResultRow key={item.id} item={item} onSelect={openSearchResult} />
              ))}
            </CommandGroup>
            <CommandSeparator />
          </>
        ) : null}

        {groupedResults.groups.size ? (
          <>
            {(["service", "location", "page", "blog"] as const).map((type, index) => {
              const items = groupedResults.groups.get(type);
              if (!items?.length) return null;

              const label = getTypeLabel(type);

              return (
                <React.Fragment key={type}>
                  <CommandGroup heading={label}>
                    {items.map((item) => (
                      <SearchResultRow key={item.id} item={item} onSelect={openSearchResult} />
                    ))}
                  </CommandGroup>
                  {index < 3 ? <CommandSeparator /> : null}
                </React.Fragment>
              );
            })}
          </>
        ) : null}

        <CommandGroup heading="Actions">
          {actions.map((action) => (
            <CommandItem
              key={action.id}
              value={action.id}
              onSelect={() => openSearchAction(action)}
              className="flex items-center gap-3 rounded-md px-3 py-3 text-white data-[selected=true]:bg-gold/25 data-[selected=true]:text-white"
            >
              <action.icon className="h-4 w-4 text-gold" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate font-medium">{action.title}</p>
                <p className="mt-0.5 hidden truncate text-xs text-white/60 sm:block">{action.description}</p>
              </div>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>

      <div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] text-xs text-white/60">
        <span className="hidden sm:inline">Use ↑ ↓ to navigate · Enter to open · Esc to close</span>
        <span className="sm:hidden">Tap a result to open</span>
      </div>
    </Command>
  );

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent onCloseAutoFocus={returnFocus} aria-describedby={undefined} className="w-[calc(100vw-1.5rem)] max-w-xl overflow-hidden border-gold/30 bg-black p-0 text-white shadow-2xl [&>button]:hidden">
          <DialogTitle className="sr-only">Search the site</DialogTitle>
          {commandContent}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      shouldScaleBackground={false}
      onAnimationEnd={(isNowOpen) => {
        if (!isNowOpen) return;
        focusSearchInput();
      }}
    >
      <DrawerContent onCloseAutoFocus={returnFocus} aria-describedby={undefined} className="mt-0 h-[85dvh] overflow-hidden border-gold/30 bg-black p-0 text-white">
        <DrawerTitle className="sr-only">Search the site</DrawerTitle>
        {commandContent}
      </DrawerContent>
    </Drawer>
  );
};

const SearchResultRow: React.FC<{ item: SearchIndexItem; onSelect: (item: SearchIndexItem) => void }> = ({ item, onSelect }) => {
  const Icon = getTypeIcon(item.type);
  const displayTitle = item.h1?.trim() || item.title;

  return (
    <CommandItem
      value={item.id}
      onSelect={() => onSelect(item)}
      className="flex items-start gap-3 rounded-md px-3 py-3 text-white data-[selected=true]:bg-gold/25 data-[selected=true]:text-white"
    >
      <Icon className="mt-0.5 h-4 w-4 flex-shrink-0 text-gold" aria-hidden="true" />
      <div className="min-w-0">
        <p className="truncate font-medium">{displayTitle}</p>
        {item.description ? (
          <p className="mt-0.5 hidden truncate text-xs text-white/60 sm:block">{item.description}</p>
        ) : null}
      </div>
      <span className="ml-auto hidden flex-shrink-0 text-xs text-white/50 md:inline">{getTypeLabel(item.type)}</span>
    </CommandItem>
  );
};

export default SiteSearch;
