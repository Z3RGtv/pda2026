import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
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
  Eye,
  Info,
  LogOut,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Share2,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react'
import {
  categories,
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
import { Google, GoogleMark } from './Google'
import { Theme } from './Theme'
import { picture } from './pictures'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/outfit'
import './style.css'
import './mobile.css'
import './night.css'

const tabs = [
  { id: 'all', name: 'Lista geral', Icon: ClipboardList },
  { id: 'shop', name: 'A comprar', Icon: ShoppingCart },
  { id: 'mine', name: 'O que levo', Icon: Backpack },
] as const
const address = 'https://z3rgtv.github.io/pda2026/'
type Dialog =
  'add' | 'edit' | 'help' | 'account' | 'sign' | 'share' | 'participants' | 'detail' | 'copy' | null

function App() {
  const { board, demo, loading, busy, saving, offline, act, enter, exit, notice, say } = useParty()
  const [dialog, open] = useState<Dialog>(null)
  const [selected, select] = useState('')
  const [tab, setTab] = useState<Tab>('all')
  const [cat, setCat] = useState('')
  const [query, search] = useState('')
  const [text, setText] = useState('')
  const { me, items, people } = board
  const name = (id: string) => people.find((p) => p.id === id)?.name || 'Participante'
  const cats = [...new Set([...categories, ...items.map((i) => i.category)])]
  const item = items.find((i) => i.id === selected)
  const counts = {
    all: items.length,
    shop: items.filter(needs).length,
    mine: items.filter((i) => i.brings.includes(me)).length,
  }
  const allRows = list(board, tab)
  const rows = allRows.filter(
    (i) =>
      (!cat || i.category === cat) &&
      norm([i.name, i.category, i.quantity, ...i.brings.map(name)].join(' ')).includes(norm(query)),
  )
  const finished = allRows.filter((i) => done(i, tab)).length
  function show(next: Tab) {
    setTab(next)
    setCat('')
    search('')
    say('')
    const filters = document.querySelector('.filters')
    if (filters && filters.getBoundingClientRect().top <= 0) window.scrollTo({ top: 0 })
    document.querySelector('.categories')?.scrollTo({ left: 0 })
  }
  useEffect(() => {
    open(null)
    show('all')
  }, [demo])
  useEffect(() => {
    if (cat && !cats.includes(cat)) setCat('')
  }, [cat, cats])
  function detail(id: string) {
    select(id)
    open('detail')
  }
  const close = () => {
    if (!busy) open(null)
  }
  async function submit(cmd: Command) {
    const ok = await act(cmd)
    if (ok) {
      open(null)
      if (cmd.op === 'add' || cmd.op === 'edit') show('all')
      if (!demo)
        say(
          cmd.op === 'delete'
            ? 'Artigo removido.'
            : cmd.op === 'add'
              ? 'Artigo adicionado.'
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
  const guestLogin = (
    <button className="secondary login" onClick={() => open('sign')}>
      <GoogleMark />
      Entrar<span className="wide"> com Google</span>
    </button>
  )
  const peopleList = (ids: string[]) =>
    ids.length === 0 ? (
      <span className="muted">Ninguém ainda</span>
    ) : (
      <div className="people">
        {ids.map((id) => (
          <span key={id}>
            <Avatar id={id} name={name(id)} />
            {name(id)}
            {me === id ? ' (tu)' : ''}
          </span>
        ))}
      </div>
    )
  return (
    <>
      <header>
        <div className="wrap top">
          <button className="brand" onClick={() => show('all')}>
            <img src="./spark.svg" width="36" height="36" alt="" />
            Meia-Noite
          </button>
          <nav>
            <button className="subtle help" onClick={() => open('help')} aria-label="Como funciona">
              <CircleHelp size={18} />
              <span>Como funciona</span>
            </button>
            <Theme />
            <button className="subtle" aria-label="Partilhar" onClick={() => open('share')}>
              <Share2 size={17} />
              <span>Partilhar</span>
            </button>
            {demo ? (
              guestLogin
            ) : loading ? (
              <button className="icon" aria-label="Sair" onClick={exit}>
                <LogOut size={18} />
              </button>
            ) : (
              <button className="account" onClick={() => open('account')} aria-label="A minha conta">
                <Avatar id={me} name={name(me)} />
                <span>{name(me)}</span>
                <ChevronDown size={16} />
              </button>
            )}
          </nav>
          {saving && <div className="saving" role="status" aria-label="A guardar alterações" />}
        </div>
      </header>
      <main className="wrap">
        <section className="banner">
          <Celebration />
          <div className="event">
            <div className="date">
              <CalendarDays size={16} strokeWidth={2.2} />
              31 de dezembro de 2026
            </div>
            <h1>Passagem de&nbsp;Ano</h1>
            {!loading && (
              <div className="attendance">
                <button onClick={() => open('participants')}>
                  <Faces ids={people.map((p) => p.id)} name={name} max={4} />
                  <span>
                    {people.length} {people.length === 1 ? 'participante' : 'participantes'}
                  </span>
                  <ChevronRight size={14} />
                </button>
                {demo && (
                  <button className="example" onClick={() => open('sign')}>
                    <Eye size={14} />
                    Demonstração
                  </button>
                )}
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
            <RefreshCw size={24} className="spin" />A abrir a lista do grupo…
          </div>
        ) : (
          <>
            <div className="tools">
              <div className="tabs">
                {tabs.map(({ id, name, Icon }) => (
                  <button key={id} aria-pressed={tab === id} onClick={() => show(id)}>
                    <Icon size={19} />
                    {name}
                    <span>{counts[id]}</span>
                  </button>
                ))}
              </div>
              <button className="primary add" onClick={() => open('add')} aria-label="Adicionar artigo">
                <Plus size={19} strokeWidth={2.5} />
                <span className="add-label">
                  Adicionar<span> artigo</span>
                </span>
              </button>
            </div>
            <div className="filters">
              <div className="categories">
                {['', ...cats].map((c) => (
                  <button className="chip" key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>
                    <CategoryIcon category={c} />
                    {c || 'Todos'}
                  </button>
                ))}
              </div>
              <label className="search">
                <Search size={17} />
                <input
                  aria-label="Pesquisar"
                  placeholder="Pesquisar..."
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                {!!query && (
                  <button aria-label="Limpar pesquisa" onClick={() => search('')}>
                    <X size={15} />
                  </button>
                )}
              </label>
            </div>
            {tab !== 'all' && (
              <div className="list-tools">
                <div>
                  <h2>{tab === 'shop' ? 'Compras do grupo' : 'A minha lista'}</h2>
                  <small>
                    {finished} de {allRows.length}{' '}
                    {tab === 'shop' ? 'comprados em grupo' : 'arrumados por mim'}
                  </small>
                </div>
                <div className="group">
                  <button
                    className="secondary"
                    disabled={!rows.length}
                    onClick={() => copy(toText(rows, tab))}
                  >
                    <Copy size={16} />
                    Copiar lista
                  </button>
                  <button
                    aria-label="Imprimir lista"
                    className="secondary print"
                    disabled={!rows.length}
                    onClick={() => window.print()}
                  >
                    <Printer size={17} />
                  </button>
                </div>
              </div>
            )}
            <section className={'table ' + tab} aria-label={tabs.find((t) => t.id === tab)?.name}>
              {!!rows.length && (
                <div className="row table-head" aria-hidden="true">
                  <div>Artigo</div>
                  <div>Categoria</div>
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
              {rows.map((i) => {
                const mine = i.brings.includes(me)
                const multiple = i.brings.length > 1
                return (
                  <article className={'row' + (done(i, tab) ? ' done' : '')} key={i.id}>
                    <button className="product" onClick={() => detail(i.id)}>
                      <img alt="" src={picture(i)} width="40" height="40" />
                      <span>
                        {i.name}
                        {i.quantity && <small>{i.quantity}</small>}
                        <small className="mobile-cat">{i.category}</small>
                      </span>
                    </button>
                    <div className="cat-wrap">
                      <span className="tag" data-category={i.category}>
                        {i.category}
                      </span>
                    </div>
                    <button
                      className="interested"
                      title={i.wants.map(name).join(', ') || 'Ninguém ainda'}
                      onClick={() => detail(i.id)}
                    >
                      <span className="mobile-prefix">Querem</span>
                      {i.wants.length ? (
                        <>
                          <Faces ids={i.wants} max={3} name={name} />
                          <span className="count">{i.wants.length}</span>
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
                          <span className="mobile-prefix">Levam</span>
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
                          <span className="mobile-prefix">Leva</span>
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
                    <button
                      className="icon more"
                      aria-label={'Detalhes de ' + i.name}
                      onClick={() => detail(i.id)}
                    >
                      <Ellipsis size={19} />
                    </button>
                  </article>
                )
              })}
              {!rows.length && (
                <div className="empty">
                  {cat || query ? (
                    <>
                      <Search size={30} />
                      Nenhum artigo encontrado.
                      <button className="link" onClick={() => show(tab)}>
                        Limpar filtros
                      </button>
                    </>
                  ) : (
                    <>
                      <CheckCheck size={32} />
                      {tab === 'shop'
                        ? 'Não há compras pendentes.'
                        : tab === 'mine'
                          ? 'Marca «Levo» nos artigos que vais levar.'
                          : 'Ainda não há artigos.'}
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
            <footer>
              {demo ? (
                <button className="link" onClick={() => open('sign')}>
                  <Info size={15} />
                  Estás a experimentar. Entra com o Google para participar.
                </button>
              ) : (
                <span>
                  <i />
                  As alterações do grupo aparecem automaticamente.
                </span>
              )}
              <button className="link small-help" onClick={() => open('help')}>
                Como funciona
              </button>
            </footer>
          </>
        )}
      </main>
      <Notice.Provider value={notice}>
        {dialog === 'help' && (
          <Modal title="Como funciona" close={close}>
            <div className="explain">
              {demo && (
                <p>
                  Estás numa demonstração com pessoas fictícias. Entra com a Google para usar a lista do
                  grupo.
                </p>
              )}
              <h3>
                <Plus size={19} />
                Adiciona um artigo
              </h3>
              <p>
                Escolhe uma categoria ou cria uma nova. Podes indicar a quantidade total e corrigir ou
                remover o que adicionares.
              </p>
              <h3>
                <ShoppingCart size={18} />
                Quero
              </h3>
              <p>
                Se alguém quiser um artigo e ninguém o levar, entra nas compras do grupo. Quando o
                comprares, marca-o como comprado.
              </p>
              <h3>
                <Backpack size={18} />
                Levo
              </h3>
              <p>
                Assume que levas o artigo. Vai para «O que levo», onde podes marcar o que já arrumaste.
                Podes assinalar as duas caixas.
              </p>
              <h3>
                <Users size={18} />
                Quem participa
              </h3>
              <p>
                Abre um artigo para veres todos os nomes. Qualquer pessoa com conta Google pode entrar e
                ver as escolhas do grupo.
              </p>
            </div>
            {demo && <div className="actions">{guestLogin}</div>}
          </Modal>
        )}
        {dialog === 'sign' && (
          <Modal title="Entrar na festa" close={close}>
            <p>
              Entra com a tua conta Google para veres a lista real e partilhares as tuas escolhas. Os
              exemplos da demonstração ficam de fora.
            </p>
            <div className="signin">{busy ? 'A entrar…' : <Google onEnter={enter} />}</div>
            <p className="small">
              Qualquer pessoa com conta Google pode participar e ver o teu nome e as tuas escolhas. Podes
              mudar o nome na tua conta. O teu email não é mostrado.
            </p>
          </Modal>
        )}
        {dialog === 'share' && (
          <Modal title="Partilhar a festa" close={close}>
            <p>Envia este link ao grupo. Qualquer pessoa que entre com o Google pode participar.</p>
            <img
              className="qr"
              src="./festa-qr.png"
              alt="Código QR para abrir a festa no telemóvel"
              width="172"
              height="172"
            />
            <input
              className="share"
              aria-label="Link da festa"
              readOnly
              value={address}
              onFocus={(e) => e.target.select()}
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
            {demo && <p>Estes nomes são exemplos. Entra para ver quem já se juntou à festa.</p>}
            {peopleList(people.map((p) => p.id))}
            <div className="actions">
              {demo ? (
                guestLogin
              ) : (
                <button className="secondary" onClick={() => open('share')}>
                  <Share2 size={16} />
                  Partilhar
                </button>
              )}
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
                Nome visível para o grupo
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
        {(dialog === 'add' || (dialog === 'edit' && item)) && (
          <Editor
            item={dialog === 'edit' ? item : undefined}
            initial={cat}
            cats={cats}
            items={items}
            busy={busy}
            close={close}
            submit={submit}
          />
        )}
        {dialog === 'detail' && item && (
          <Modal title={item.name} close={close}>
            <p>
              {item.category}
              {item.quantity ? ' · ' + item.quantity : ''}
              {item.creator ? ' · Adicionado por ' + name(item.creator) : ' · Sugestão inicial'}
            </p>
            <div className="details">
              <h3>Quem quer · {personCount(item.wants.length)}</h3>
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
                  <ShoppingCart size={16} />
                  Na lista de compras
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
            <div className="actions">
              {item.creator === me && (
                <button className="secondary" disabled={busy} onClick={() => open('edit')}>
                  <Pencil size={15} />
                  Editar
                </button>
              )}
              <button className="primary" disabled={busy} onClick={close}>
                Fechar
              </button>
            </div>
          </Modal>
        )}
        {(dialog === 'detail' || dialog === 'edit') && !item && (
          <Modal title="Artigo removido" close={close}>
            <p>O artigo já não faz parte da lista.</p>
          </Modal>
        )}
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
