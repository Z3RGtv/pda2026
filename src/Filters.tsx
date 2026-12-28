import { useRef, useState } from 'react'
import {
  ChevronDown,
  Copy,
  Heart,
  Printer,
  Search,
  SlidersHorizontal,
  X,
  Menu,
  Users,
} from 'lucide-react'
import { CategoryIcon, Modal } from './Controls'
import type { Filter, Tab } from './model'

export type Selection = { category: string; wanted: boolean; status: Filter }
export const noFilters: Selection = { category: '', wanted: false, status: 'all' }

type Props = {
  openMenu: () => void
  openPeople: () => void
  participants: number
  tab: Tab
  categories: string[]
  selection: Selection
  setSelection: (next: Selection) => void
  query: string
  search: (value: string) => void
  copy: () => void
  count: number
  finished: number
}

export function Filters({
  tab,
  openMenu,
  openPeople,
  participants,
  categories,
  selection,
  setSelection,
  query,
  search,
  copy,
  count,
  finished,
}: Props) {
  const searchInput = useRef<HTMLInputElement>(null)
  const [finding, setFinding] = useState(false)
  const [draft, setDraft] = useState<Selection | null>(null)
  const statuses: Partial<Record<Filter, string>> =
    tab === 'all'
      ? { all: 'Todos', missing: 'Por comprar', bringing: 'Já alguém leva' }
      : tab === 'shop'
        ? { all: 'Todos', pending: 'Por comprar', done: 'Comprado' }
        : { all: 'Todos', pending: 'Por arrumar', done: 'Arrumado' }
  const { category, wanted, status } = selection
  const active = [
    { label: category, clear: () => setSelection({ ...selection, category: '' }) },
    {
      label: wanted ? 'Só o que quero' : '',
      clear: () => setSelection({ ...selection, wanted: false }),
    },
    {
      label: status !== 'all' ? statuses[status] : '',
      clear: () => setSelection({ ...selection, status: 'all' }),
    },
  ].filter((f) => f.label)

  return (
    <>
      <div className={'list-bar mode-' + tab}>
        <div className="bar-buttons">
          {tab === 'all' && (
            <button className="mobile-action group-size" aria-label="Participantes" onClick={openPeople}>
              <Users size={18} />
              {participants}
            </button>
          )}
          <button
            className="mobile-action"
            aria-label={finding || query ? 'Fechar pesquisa' : 'Abrir pesquisa'}
            aria-expanded={finding || !!query}
            onClick={() => {
              if (finding || query) {
                search('')
                setFinding(false)
              } else {
                setFinding(true)
                requestAnimationFrame(() => searchInput.current?.focus())
              }
            }}
          >
            <Search size={18} />
          </button>
          <div className={'lookup' + (finding || query ? ' expanded' : '')}>
            <Search size={17} />
            <input
              ref={searchInput}
              aria-label="Pesquisar"
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setFinding(false)
                  search('')
                }
              }}
              placeholder="Pesquisar"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            {(query || finding) && (
              <button
                aria-label="Limpar pesquisa"
                onClick={() => {
                  search('')
                  setFinding(false)
                }}
              >
                <X size={16} />
              </button>
            )}
          </div>
          <button
            className="secondary filter-open"
            aria-label="Filtros"
            aria-haspopup="dialog"
            aria-expanded={!!draft}
            onClick={() => setDraft(selection)}
          >
            <SlidersHorizontal size={17} />
            <span>Filtros</span>
          </button>
          {tab !== 'all' && (
            <>
              <button
                className="secondary export"
                aria-label="Copiar lista"
                title="Copiar lista"
                onClick={copy}
                disabled={!count}
              >
                <Copy size={17} />
                <span>Copiar</span>
              </button>
              <button
                aria-label="Imprimir lista"
                title="Imprimir lista"
                className="secondary export"
                disabled={!count}
                onClick={() => window.print()}
              >
                <Printer size={17} />
              </button>
            </>
          )}
        </div>
        {tab === 'all' ? (
          <>
            <span className="mobile-caption want">Quero</span>
            <span className="mobile-caption bring">Levo</span>
          </>
        ) : (
          <span className="mobile-caption bring">{tab === 'shop' ? 'Comprado' : 'Arrumado'}</span>
        )}
        <button
          className="mobile-action menu-toggle"
          aria-label="Menu"
          aria-haspopup="dialog"
          onClick={openMenu}
        >
          <Menu size={21} />
        </button>
      </div>
      {!!active.length && (
        <div className="applied">
          {active.map((f, i) => (
            <button
              key={i}
              className="chip"
              aria-pressed="true"
              aria-label={'Remover filtro ' + f.label}
              onClick={f.clear}
            >
              {f.label}
              <X size={14} />
            </button>
          ))}
          {active.length > 1 && (
            <button className="link" onClick={() => setSelection(noFilters)}>
              Limpar filtros
            </button>
          )}
        </div>
      )}
      {tab !== 'all' && count > 0 && (
        <div className="progress">
          <progress
            value={finished}
            max={count}
            aria-label={tab === 'shop' ? 'Comprados' : 'Arrumados'}
          />
          <span>
            {finished} / {count}
          </span>
        </div>
      )}
      {draft && (
        <Modal title="Filtros" close={() => setDraft(null)}>
          <button
            className="chip only-mine"
            aria-pressed={draft.wanted}
            onClick={() => setDraft({ ...draft, wanted: !draft.wanted })}
          >
            <Heart size={16} fill={draft.wanted ? 'currentColor' : 'none'} />
            Só o que quero
          </button>
          <h3>Categoria</h3>
          <div className="filter-choices">
            {['', ...categories].map((c) => (
              <button
                className="chip"
                key={c}
                aria-pressed={draft.category === c}
                onClick={() => setDraft({ ...draft, category: c })}
              >
                <CategoryIcon category={c} />
                {c || 'Todas'}
              </button>
            ))}
          </div>
          <label className="field">
            Estado
            <span className="select">
              <select
                aria-label="Filtrar por estado"
                value={draft.status}
                onChange={(e) => setDraft({ ...draft, status: e.target.value as Filter })}
              >
                {Object.entries(statuses).map(([id, title]) => (
                  <option key={id} value={id}>
                    {title}
                  </option>
                ))}
              </select>
              <ChevronDown size={16} />
            </span>
          </label>
          <div className="actions">
            <button
              className="subtle"
              onClick={() => {
                setSelection(noFilters)
                search('')
                setDraft(null)
              }}
            >
              Limpar
            </button>
            <button
              className="primary"
              onClick={() => {
                setSelection(draft)
                setDraft(null)
              }}
            >
              Aplicar
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
