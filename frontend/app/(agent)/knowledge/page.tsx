"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, FileText, Search, ThumbsUp, ThumbsDown, Star } from "lucide-react";
import {
  api,
  HelpCenterArticle,
  HelpCenterArticleListItem,
  HelpCenterCategory,
  HelpCenterSection,
} from "@/lib/api";

export default function KnowledgePage() {
  const [categories, setCategories] = useState<HelpCenterCategory[]>([]);
  const [sections, setSections] = useState<HelpCenterSection[]>([]);
  const [openCategories, setOpenCategories] = useState<Set<number>>(new Set());
  const [selectedSection, setSelectedSection] = useState<HelpCenterSection | null>(null);
  const [articles, setArticles] = useState<HelpCenterArticleListItem[]>([]);
  const [selectedArticle, setSelectedArticle] = useState<HelpCenterArticle | null>(null);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<HelpCenterArticleListItem[] | null>(null);

  useEffect(() => {
    api.helpCenterCategories().then((cats) => {
      setCategories(cats);
      setOpenCategories(new Set(cats.map((c) => c.id)));
    });
    api.helpCenterSections().then(setSections);
  }, []);

  useEffect(() => {
    if (selectedSection) {
      api.helpCenterArticles({ sectionId: selectedSection.id }).then(setArticles);
      setSelectedArticle(null);
    }
  }, [selectedSection]);

  useEffect(() => {
    if (query.trim().length < 2) {
      setSearchResults(null);
      return;
    }
    const t = setTimeout(() => {
      api.helpCenterArticles({ search: query.trim() }).then(setSearchResults);
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  const sectionsByCategory = useMemo(() => {
    const map = new Map<number, HelpCenterSection[]>();
    for (const s of sections) {
      if (s.category_id == null) continue;
      if (!map.has(s.category_id)) map.set(s.category_id, []);
      map.get(s.category_id)!.push(s);
    }
    return map;
  }, [sections]);

  const openArticle = async (item: HelpCenterArticleListItem) => {
    const full = await api.helpCenterArticle(item.id);
    setSelectedArticle(full);
  };

  const toggleCategory = (id: number) => {
    setOpenCategories((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="flex min-w-0 flex-1">
      <aside className="w-72 flex-shrink-0 overflow-y-auto border-r border-zdgray-200 bg-white px-4 py-4">
        <h1 className="mb-3 text-lg font-semibold text-zdgray-900">Central de Ajuda</h1>
        <div className="relative mb-4">
          <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zdgray-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Pesquisar artigos…"
            className="w-full rounded border border-zdgray-300 py-1.5 pl-7 pr-2 text-sm outline-none"
          />
        </div>
        {categories.map((cat) => (
          <div key={cat.id} className="mb-1">
            <button
              onClick={() => toggleCategory(cat.id)}
              className="flex w-full items-center gap-1.5 rounded px-1 py-1.5 text-left text-sm font-semibold text-zdgray-900 hover:bg-zdgray-50"
            >
              {openCategories.has(cat.id) ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              <span className="min-w-0 flex-1 truncate">{cat.name}</span>
            </button>
            {openCategories.has(cat.id) && (
              <ul className="ml-4 border-l border-zdgray-100 pl-2">
                {(sectionsByCategory.get(cat.id) || []).map((s) => (
                  <li key={s.id}>
                    <button
                      onClick={() => {
                        setSelectedSection(s);
                        setSearchResults(null);
                        setQuery("");
                      }}
                      className={`block w-full truncate rounded px-2 py-1 text-left text-sm ${
                        selectedSection?.id === s.id
                          ? "bg-blue-50 font-medium text-blue-700"
                          : "text-zdgray-700 hover:bg-zdgray-50"
                      }`}
                    >
                      {s.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </aside>

      <main className="min-w-0 flex-1 overflow-y-auto bg-white">
        {selectedArticle ? (
          <div className="mx-auto max-w-3xl px-8 py-6">
            <button
              onClick={() => setSelectedArticle(null)}
              className="mb-3 text-sm text-blue-600 hover:underline"
            >
              ← Voltar
            </button>
            <div className="mb-1 flex items-center gap-2">
              <h1 className="text-2xl text-zdgray-900">{selectedArticle.title}</h1>
              {selectedArticle.promoted && <Star size={16} className="fill-amber-400 text-amber-400" />}
            </div>
            <div className="mb-5 flex items-center gap-3 text-xs text-zdgray-500">
              <span>Atualizado em {new Date(selectedArticle.updated_at).toLocaleDateString("pt-BR")}</span>
              <span className="flex items-center gap-1">
                <ThumbsUp size={12} /> {selectedArticle.vote_sum >= 0 ? selectedArticle.vote_sum : 0}
              </span>
              <span className="flex items-center gap-1">
                <ThumbsDown size={12} /> {selectedArticle.vote_sum < 0 ? -selectedArticle.vote_sum : 0}
              </span>
            </div>
            <div
              className="prose prose-sm max-w-none"
              dangerouslySetInnerHTML={{ __html: selectedArticle.body || "" }}
            />
          </div>
        ) : searchResults ? (
          <div className="px-8 py-6">
            <h2 className="mb-3 text-sm font-semibold text-zdgray-700">
              {searchResults.length} resultado(s) para &quot;{query}&quot;
            </h2>
            <ArticleList items={searchResults} onOpen={openArticle} />
          </div>
        ) : selectedSection ? (
          <div className="px-8 py-6">
            <h2 className="mb-1 text-xl text-zdgray-900">{selectedSection.name}</h2>
            {selectedSection.description && (
              <p className="mb-4 text-sm text-zdgray-600">{selectedSection.description}</p>
            )}
            <ArticleList items={articles} onOpen={openArticle} />
          </div>
        ) : (
          <div className="flex h-full items-center justify-center text-center text-sm text-zdgray-500">
            <div>
              <div className="mb-1 text-base font-medium text-zdgray-700">Selecione uma seção</div>
              Artigos da base de conhecimento.
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function ArticleList({
  items,
  onOpen,
}: {
  items: HelpCenterArticleListItem[];
  onOpen: (item: HelpCenterArticleListItem) => void;
}) {
  if (items.length === 0) {
    return <div className="text-sm text-zdgray-500">Nenhum artigo aqui.</div>;
  }
  return (
    <ul className="divide-y divide-zdgray-100 rounded border border-zdgray-200">
      {items.map((a) => (
        <li key={a.id}>
          <button
            onClick={() => onOpen(a)}
            className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm hover:bg-zdgray-50"
          >
            <FileText size={14} className="flex-shrink-0 text-zdgray-400" />
            <span className="min-w-0 flex-1 truncate text-zdgray-900">{a.title}</span>
            {a.promoted && <Star size={13} className="flex-shrink-0 fill-amber-400 text-amber-400" />}
          </button>
        </li>
      ))}
    </ul>
  );
}
