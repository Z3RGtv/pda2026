import { createRoot } from 'react-dom/client'
import { Fragment, useEffect, useState } from 'react'
import {
  ArrowRight,
  Backpack,
  CalendarDays,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CircleHelp,
  ClipboardList,
  Copy,
  Ellipsis,
  Heart,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Share2,
  ShoppingCart,
  Trash2,
  Users,
  Sun,
  Moon,
  UserCircle,
} from 'lucide-react'
import {
  categories,
  compare,
  matches,
  type Item,
  done,
  list,
  needs,
  norm,
  personCount,
  toText,
  type Command,
  type Tab,
} from './model'
import { Avatar, CategoryIcon, Choice, Editor, Faces, Modal, Notice } from './Controls'
import { Celebration } from './Celebration'
import { useParty } from './useParty'
import { Filters, noFilters, type Selection } from './Filters'
import { Google } from './Google'
import { ThemeOptions, useTheme } from './Theme'
import { picture } from './pictures'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/outfit'
import './style.css'
import './mobile.css'
import './night.css'
import './board.css'

const tabs = [
  { id: 'all', name: 'Lista geral', Icon: ClipboardList },
  { id: 'shop', name: 'A comprar', Icon: ShoppingCart },
  { id: 'mine', name: 'O que levo', Icon: Backpack },
] as const
const address = 'https://z3rgtv.github.io/pda2026/'
type Dialog =
  | 'add'
  | 'edit'
  | 'manage'
  | 'delete'
  | 'help'
  | 'menu'
  | 'theme'
  | 'account'
  | 'share'
  | 'participants'
  | 'detail'
  | 'copy'
  | null

function Summary({
  item,
  me,
  name,
  tab,
}: {
  tab: Tab
  item: Item
  me: string
  name: (id: string) => string
}) {
  const first = item.brings[0]
  if (tab !== 'all') {
    if (!item.wants.length) return null
    return (
      <small className="summary">
        <span>
          <Heart size={13} />
          {personCount(item.wants.length)}
        </span>
      </small>
    )
  }
  if (!item.buyer && !first && !item.wants.length) return null
  return (
    <small className="summary">
      {item.wants.length > 0 && (
        <span aria-label={personCount(item.wants.length) + ' com interesse'}>
          <Heart size={13} />
          {item.wants.length}
        </span>
      )}
      {item.buyer ? (
        <span className="bought">
          <CircleCheck size={13} />
          Comprado
        </span>
      ) : first ? (
        <span title={item.brings.map(name).join(', ')}>
          <Backpack size={13} />
          <span className="truncate">{first === me ? 'Tu' : name(first)}</span>
          {item.brings.length > 1 && ' +' + (item.brings.length - 1)}
        </span>
      ) : (
        <span className="to-buy">
          <ShoppingCart size={13} />A comprar
        </span>
      )}
    </small>
  )
}

function App() {
  const { board, guest, loading, busy, saving, offline, act, enter, exit, notice, say } = useParty()
  const theme = useTheme()
  const [dialog, open] = useState<Dialog>(null)
  const [selected, select] = useState('')
  const [tab, setTab] = useState<Tab>('all')
  const [selection, setSelection] = useState<Selection>(noFilters)
  const { category: cat, wanted, status } = selection
  const [query, search] = useState('')
  const [text, setText] = useState('')
  const { me, items, people } = board
  const name = (id: string) => people.find((p) => p.id === id)?.name || 'Participante'
  const cats = [...new Set([...categories, ...items.map((i) => i.category)])].sort(compare)
  const item = items.find((i) => i.id === selected)
  const counts = {
    all: items.length,
    shop: items.filter(needs).length,
    mine: items.filter((i) => i.brings.includes(me)).length,
  }
  const allRows = list(board, tab)
  const availableCategories = new Set(allRows.map((i) => i.category))
  const rows = allRows.filter(
    (i) =>
      (!cat || i.category === cat) &&
      (!wanted || matches(i, me, 'wanted', tab)) &&
      matches(i, me, status, tab) &&
      norm([i.name, i.category, i.quantity, ...i.brings.map(name)].join(' ')).includes(norm(query)),
  )
  const filtered = allRows.length > 0 && !!(cat || query || wanted || status !== 'all')
  const finished = rows.filter((i) => done(i, tab)).length
  function show(next: Tab, clearNotice = true) {
    setTab(next)
    setSelection(noFilters)
    search('')
    if (clearNotice) say('')
    window.scrollTo({ top: 0 })
  }
  useEffect(() => {
    open((current) => (!guest && current === 'add' ? 'add' : null))
    show('all', false)
  }, [guest, me])
  useEffect(() => {
    if (cat && !cats.includes(cat)) setSelection((prev) => ({ ...prev, category: '' }))
  }, [cat, cats])
  useEffect(() => {
    if (!loading && !items.length) {
      setTab('all')
      setSelection(noFilters)
      search('')
    }
  }, [loading, items.length])
  function detail(id: string, view: 'detail' | 'manage' = 'detail') {
    say('')
    select(id)
    open(view)
  }
  const close = () => {
    if (!busy) open(null)
  }
  async function submit(cmd: Command) {
    const ok = await act(cmd)
    if (ok) {
      open(null)
      if (cmd.op === 'add') show('all')
      if (cmd.op === 'edit') {
        if (cat && cat !== cmd.category) setSelection((prev) => ({ ...prev, category: '' }))
        if (
          query &&
          !norm(
            [cmd.name, cmd.category, cmd.quantity, ...(item?.brings.map(name) ?? [])].join(' '),
          ).includes(norm(query))
        )
          search('')
        requestAnimationFrame(() =>
          document.getElementById('item-' + cmd.id)?.scrollIntoView({ block: 'center' }),
        )
      }
      if (!guest)
        say(
          cmd.op === 'delete'
            ? 'Artigo eliminado.'
            : cmd.op === 'add'
              ? 'Artigo adicionado.'
              : cmd.op === 'edit' && item?.category !== cmd.category
                ? 'Movido para ' + cmd.category + '.'
                : 'Alterações guardadas.',
        )
    }
    return ok
  }
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value)
      open(null)
      say(value === address ? 'Link copiado.' : 'Lista copiada.')
    } catch {
      setText(value)
      open('copy')
    }
  }
  const peopleList = (ids: string[]) =>
    ids.length === 0 ? (
      <span className="muted">Ninguém</span>
    ) : (
      <div className="people">
        {ids.map((id) => (
          <span key={id}>
            <Avatar id={id} name={name(id)} />
            {me === id ? 'Tu' : name(id)}
          </span>
        ))}
      </div>
    )
  return (
    <>
      <header className={guest ? '' : 'signed'}>
        <div className="wrap top">
          <button className="brand" onClick={() => show('all')}>
            <img src="./spark.svg" width="36" height="36" alt="" />
            Meia-Noite
          </button>
          <nav>
            <button
              className="subtle help"
              title="Como funciona"
              onClick={() => open('help')}
              aria-label="Como funciona"
            >
              <CircleHelp size={18} />
            </button>
            <button
              className="subtle theme"
              onClick={() => open('theme')}
              title="Tema"
              aria-label="Mudar tema"
            >
              {theme.dark ? <Sun size={19} /> : <Moon size={18} />}
            </button>
            <button
              className="subtle"
              title="Partilhar"
              aria-label="Partilhar"
              onClick={() => open('share')}
            >
              <Share2 size={17} />
            </button>
            {!guest &&
              (loading ? (
                <button className="icon" aria-label="Sair" onClick={exit}>
                  <LogOut size={18} />
                </button>
              ) : (
                <button className="account" onClick={() => open('account')} aria-label="A minha conta">
                  <Avatar id={me} name={name(me)} />
                  <span>{name(me)}</span>
                  <ChevronDown size={16} />
                </button>
              ))}
          </nav>
        </div>
      </header>
      {saving && <div className="saving" role="status" aria-label="A guardar alterações" />}
      <main className={guest ? 'wrap guest' : 'wrap board'}>
        <section className="banner">
          <Celebration />
          <div className="event">
            <div className="date">
              <CalendarDays size={16} strokeWidth={2.2} />
              31 dez 2026
            </div>
            <h1>Passagem de&nbsp;Ano</h1>
            {!guest && !loading && (
              <div className="attendance">
                <button onClick={() => open('participants')}>
                  <Faces ids={people.map((p) => p.id)} name={name} max={4} />
                  <span>
                    {people.length} {people.length === 1 ? 'participante' : 'participantes'}
                  </span>
                  <ChevronRight size={14} />
                </button>
              </div>
            )}
          </div>
        </section>
        {offline && (
          <div role="alert" className="alert">
            <RefreshCw size={16} />
            Sem ligação ao grupo. A tentar de novo…
          </div>
        )}
        {loading ? (
          <div className="empty">
            <RefreshCw size={24} className="spin" />A abrir…
          </div>
        ) : (
          <>
            {!guest && items.length > 0 && (
              <div className="tools">
                <div className="tabs">
                  {tabs.map(({ id, name, Icon }) => (
                    <button key={id} aria-pressed={tab === id} onClick={() => show(id)}>
                      <Icon size={19} />
                      {name}
                      {counts[id] > 0 && <span>{counts[id]}</span>}
                    </button>
                  ))}
                </div>
                <button
                  className="primary add"
                  onClick={() => open('add')}
                  aria-label="Adicionar artigo"
                >
                  <Plus size={19} strokeWidth={2.5} />
                  <span className="add-label">Adicionar</span>
                </button>
              </div>
            )}
            {guest ? (
              <section className="table welcome">
                <div className="welcome-icon">
                  <ClipboardList size={32} />
                </div>
                <h2>Quem leva o quê?</h2>
                <div className="signin">
                  {busy ? 'A entrar…' : dialog !== 'add' && <Google onEnter={enter} />}
                </div>
                <p className="small">Quem entrar vê o teu nome e as tuas escolhas.</p>
                <button className="link" onClick={() => open('add')}>
                  Ver sugestões <ArrowRight size={16} />
                </button>
              </section>
            ) : (
              <>
                {!!items.length && (
                  <Filters
                    key={tab}
                    tab={tab}
                    openMenu={() => open('menu')}
                    openPeople={() => open('participants')}
                    participants={people.length}
                    categories={cats.filter((c) => availableCategories.has(c))}
                    selection={selection}
                    setSelection={setSelection}
                    query={query}
                    search={search}
                    count={rows.length}
                    finished={finished}
                    copy={() => copy(toText(rows, tab))}
                  />
                )}
                <section
                  className={'table ' + tab + (rows.some((i) => i.creator === me) ? ' editable' : '')}
                  aria-label={tabs.find((t) => t.id === tab)?.name}
                >
                  {rows.map((i, index) => {
                    const mine = i.brings.includes(me)
                    const multiple = i.brings.length > 1
                    return (
                      <Fragment key={i.id}>
                        {i.category !== rows[index - 1]?.category && (
                          <div className="row table-head category-heading">
                            <h3 className="tag" data-category={i.category}>
                              <CategoryIcon category={i.category} />
                              {i.category}
                            </h3>
                            <div>Quem quer</div>
                            <div>{tab === 'shop' ? 'Estado' : 'Quem leva'}</div>
                            {tab === 'all' ? (
                              <>
                                <div className="center">Quero</div>
                                <div className="center">Levo</div>
                              </>
                            ) : (
                              <div className="center">{tab === 'shop' ? 'Comprado' : 'Arrumado'}</div>
                            )}
                          </div>
                        )}
                        <article id={'item-' + i.id} className={'row' + (done(i, tab) ? ' done' : '')}>
                          <button className="product" onClick={() => detail(i.id)}>
                            <i
                              className="tag category-symbol"
                              data-category={i.category}
                              title={i.category}
                              aria-label={i.category}
                              role="img"
                            >
                              <CategoryIcon category={i.category} />
                            </i>
                            <img alt="" src={picture(i)} width="40" height="40" />
                            <span>
                              {i.name}
                              {i.quantity && <small>{i.quantity}</small>}
                              <Summary tab={tab} item={i} name={name} me={me} />
                            </span>
                          </button>
                          <button
                            className="interested"
                            title={i.wants.map(name).join(', ') || 'Ninguém ainda'}
                            onClick={() => detail(i.id)}
                          >
                            {i.wants.length ? (
                              <>
                                <Faces ids={i.wants} max={3} name={name} />
                                <span
                                  className="count"
                                  data-unit={i.wants.length === 1 ? ' pessoa' : ' pessoas'}
                                >
                                  {i.wants.length}
                                </span>
                              </>
                            ) : (
                              <span className="muted">—</span>
                            )}
                          </button>
                          <button className="provider" onClick={() => detail(i.id)}>
                            {i.buyer ? (
                              <span className="success">
                                <CircleCheck size={15} />
                                Comprado
                              </span>
                            ) : multiple ? (
                              <>
                                <Faces ids={i.brings} max={2} name={name} />
                                <span className="provider-names">
                                  {i.brings
                                    .slice(0, 2)
                                    .map((id) => (id === me ? 'Tu' : name(id)))
                                    .join(', ')}
                                </span>
                              </>
                            ) : i.brings.length ? (
                              <>
                                <Avatar id={i.brings[0]} name={name(i.brings[0])} />
                                <span className="provider-names">{mine ? 'Tu' : name(i.brings[0])}</span>
                              </>
                            ) : i.wants.length ? (
                              <span className="missing">
                                <ShoppingCart size={15} />A comprar
                              </span>
                            ) : (
                              <span className="muted">Por definir</span>
                            )}
                          </button>
                          {tab === 'all' ? (
                            <>
                              <Choice
                                label={'Quero ' + i.name}
                                checked={i.wants.includes(me)}
                                kind="wants"
                                change={(value) => act({ op: 'wants', id: i.id, value })}
                                disabled={busy}
                                text="Quero"
                              />
                              <Choice
                                label={'Levo ' + i.name}
                                checked={mine}
                                kind="brings"
                                change={(value) => act({ op: 'brings', id: i.id, value })}
                                disabled={busy}
                                text="Levo"
                              />
                            </>
                          ) : (
                            <Choice
                              label={(tab === 'shop' ? 'Comprei ' : 'Arrumei ') + i.name}
                              checked={done(i, tab)}
                              kind="complete"
                              change={(value) =>
                                act({ op: tab === 'shop' ? 'buy' : 'packed', id: i.id, value })
                              }
                              disabled={busy}
                              text={tab === 'shop' ? 'Comprado' : 'Arrumado'}
                            />
                          )}
                          {i.creator === me && (
                            <button
                              className="icon more"
                              aria-label={'Editar ou eliminar ' + i.name}
                              aria-haspopup="dialog"
                              title="Editar ou eliminar"
                              onClick={() => detail(i.id, 'manage')}
                            >
                              <Ellipsis size={21} />
                            </button>
                          )}
                        </article>
                      </Fragment>
                    )
                  })}
                  {!rows.length && (
                    <div className="empty">
                      {filtered ? (
                        <>
                          <Search size={30} />
                          Nenhum artigo encontrado.
                        </>
                      ) : (
                        <>
                          {tab === 'all' ? (
                            <div className="welcome-icon">
                              <ClipboardList size={32} />
                            </div>
                          ) : (
                            <CheckCheck size={32} />
                          )}
                          {tab === 'shop' ? (
                            'Nada por comprar.'
                          ) : tab === 'mine' ? (
                            'Marca «Levo» na lista geral.'
                          ) : (
                            <>
                              <h2>Lista vazia</h2>
                              <button className="primary" onClick={() => open('add')}>
                                <Plus size={18} />
                                Adicionar artigo
                              </button>
                            </>
                          )}
                          {tab !== 'all' && (
                            <button className="link" onClick={() => show('all')}>
                              Ver lista geral <ArrowRight size={16} />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </section>
              </>
            )}
          </>
        )}
      </main>
      <Notice.Provider value={notice}>
        {dialog === 'theme' && (
          <Modal title="Tema" close={close}>
            <ThemeOptions theme={theme} close={close} />
          </Modal>
        )}
        {dialog === 'menu' && (
          <Modal title="Meia-Noite" close={close}>
            <div className="party-menu">
              <button onClick={() => open('participants')}>
                <Users />
                Participantes ({people.length})
              </button>
              <button onClick={() => open('share')}>
                <Share2 />
                Partilhar
              </button>
              <button onClick={() => open('theme')}>{theme.dark ? <Sun /> : <Moon />}Tema</button>
              <button onClick={() => open('help')}>
                <CircleHelp />
                Como funciona
              </button>
              <button onClick={() => open('account')}>
                <UserCircle />A minha conta
              </button>
              <button disabled={busy || saving} onClick={exit}>
                <LogOut />
                Terminar sessão
              </button>
            </div>
          </Modal>
        )}
        {dialog === 'help' && (
          <Modal title="Como funciona" close={close}>
            <div className="explain">
              <p>
                <Heart size={18} />
                <span>
                  <b>Quero</b> marca o teu interesse.
                </span>
              </p>
              <p>
                <Backpack size={18} />
                <span>
                  <b>Levo</b> põe o artigo na tua lista.
                </span>
              </p>
              <p>
                <ShoppingCart size={18} />
                <span>
                  Se alguém quiser e ninguém levar, vai para <b>A comprar</b>.
                </span>
              </p>
              <p>
                <Users size={18} />
                <span>Toca num artigo para ver os nomes.</span>
              </p>
            </div>
          </Modal>
        )}
        {dialog === 'share' && (
          <Modal title="Partilhar a festa" close={close}>
            <p>Qualquer pessoa com Google pode entrar.</p>
            <img
              className="qr"
              src="./festa-qr.png"
              alt="Código QR para abrir a festa no telemóvel"
              width="172"
              height="172"
            />

            <div className="actions">
              {typeof navigator.share === 'function' && (
                <button
                  className="secondary"
                  onClick={() =>
                    navigator.share({ title: 'Passagem de Ano', url: address }).catch(() => {})
                  }
                >
                  <Share2 size={16} />
                  Partilhar
                </button>
              )}
              <button className="primary" onClick={() => copy(address)}>
                <Copy size={16} />
                Copiar link
              </button>
            </div>
          </Modal>
        )}
        {dialog === 'copy' && (
          <Modal title="Copiar" close={close}>
            <textarea
              aria-label="Texto para copiar"
              readOnly
              value={text}
              onFocus={(e) => e.target.select()}
            />
          </Modal>
        )}
        {dialog === 'participants' && (
          <Modal title="Participantes" close={close}>
            {peopleList(people.map((p) => p.id))}
            <div className="actions">
              <button className="secondary" onClick={() => open('share')}>
                <Share2 size={16} />
                Partilhar
              </button>
            </div>
          </Modal>
        )}
        {dialog === 'account' && (
          <Modal title="A minha conta" close={close}>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const n = String(new FormData(e.currentTarget).get('name')).trim()
                if (n) void submit({ op: 'profile', name: n })
              }}
            >
              <label className="field">
                Nome no grupo
                <input required name="name" maxLength={36} defaultValue={name(me)} />
              </label>
              <div className="actions">
                <button type="button" className="secondary" disabled={busy || saving} onClick={exit}>
                  <LogOut size={17} />
                  Sair
                </button>
                <button className="primary" disabled={busy}>
                  Guardar
                </button>
              </div>
            </form>
          </Modal>
        )}
        {(dialog === 'add' || ((dialog === 'edit' || dialog === 'delete') && item?.creator === me)) && (
          <Editor
            item={dialog === 'add' ? undefined : item}
            deleting={dialog === 'delete'}
            initial={cat}
            cats={cats}
            items={items}
            busy={busy || loading}
            signIn={guest ? enter : undefined}
            close={close}
            submit={submit}
          />
        )}
        {(dialog === 'detail' || dialog === 'manage') && item && (
          <Modal title={item.name} close={close}>
            <p>
              {item.category}
              {item.quantity ? ' · ' + item.quantity : ''}
            </p>
            {dialog === 'detail' && (
              <>
                <div className="details">
                  <h3>Quem quer</h3>
                  {peopleList(item.wants)}
                  <h3>Quem leva</h3>
                  {peopleList(item.brings)}
                  {item.buyer && (
                    <p className="success">
                      <CircleCheck size={16} />
                      Comprado por {name(item.buyer)}
                    </p>
                  )}
                  {needs(item) && (
                    <p className="missing">
                      <ShoppingCart size={16} />A comprar
                    </p>
                  )}
                </div>
                <div className="form-checks">
                  <Choice
                    label="Quero"
                    kind="wants"
                    text="Quero"
                    checked={item.wants.includes(me)}
                    change={(value) => act({ op: 'wants', id: item.id, value })}
                    disabled={busy}
                  />
                  <Choice
                    label="Levo"
                    kind="brings"
                    text="Levo"
                    checked={item.brings.includes(me)}
                    change={(value) => act({ op: 'brings', id: item.id, value })}
                    disabled={busy}
                  />
                </div>
              </>
            )}
            {item.creator === me && (
              <div className="actions item-actions">
                <button className="secondary" disabled={busy} onClick={() => open('edit')}>
                  <Pencil size={17} />
                  Editar
                </button>
                <button className="secondary red" disabled={busy} onClick={() => open('delete')}>
                  <Trash2 size={17} />
                  Eliminar
                </button>
              </div>
            )}
          </Modal>
        )}
        {(dialog === 'detail' || dialog === 'edit' || dialog === 'manage' || dialog === 'delete') &&
          !item && <Modal title="Artigo eliminado" close={close} />}
      </Notice.Provider>
      {!dialog && notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
