import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Check,
  ChevronDown,
  X,
  Trash2,
  Plus,
  Utensils,
  Popcorn,
  Wine,
  CakeSlice,
  Dices,
  Package,
  Tag,
  LayoutGrid,
} from 'lucide-react'
import { picture } from './pictures'
import { Google } from './Google'
import { suggestions, norm, type Command, type Item } from './model'

export const Notice = createContext('')
export function Modal({
  title,
  children,
  close,
}: {
  title: string
  children?: ReactNode
  close: () => void
}) {
  const notice = useContext(Notice)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-heading"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialog-content">
        <div className="modal-head">
          <h2 id="modal-heading">{title}</h2>
          <button className="icon" aria-label="Fechar" onClick={close}>
            <X size={21} />
          </button>
        </div>
        {children}
        {notice && (
          <p role="status" className="dialog-notice">
            {notice}
          </p>
        )}
      </div>
    </dialog>
  )
}

export function Choice({
  label,
  checked,
  kind,
  change,
  disabled = false,
  text,
}: {
  label: string
  checked: boolean
  kind: string
  change: (v: boolean) => void
  disabled?: boolean
  text?: string
}) {
  return (
    <label className={'choice ' + kind}>
      <input
        type="checkbox"
        checked={checked}
        aria-label={label}
        disabled={disabled}
        onChange={(e) => change(e.target.checked)}
      />
      <span className="box">
        <Check size={16} strokeWidth={3.5} />
      </span>
      {text && <span className="choice-label">{text}</span>}
    </label>
  )
}
const icons: Record<string, typeof Tag> = {
  '': LayoutGrid,
  Jantar: Utensils,
  Petiscos: Popcorn,
  Bebidas: Wine,
  Sobremesas: CakeSlice,
  Diversão: Dices,
  Material: Package,
}
export function CategoryIcon({ category }: { category: string }) {
  const Icon = Object.hasOwn(icons, category) ? icons[category] : Tag
  return <Icon size={16} strokeWidth={2} />
}
export function color(id: string) {
  return Array.from(id).reduce((a, c) => a + c.charCodeAt(0), 0) % 8
}
export function Avatar({ id, name }: { id: string; name: string }) {
  return (
    <span aria-hidden="true" className={'avatar a' + color(id)} title={name}>
      {name
        .split(' ')
        .map((w) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()}
    </span>
  )
}
export function Faces({
  ids,
  name,
  max = 4,
}: {
  ids: string[]
  name: (id: string) => string
  max?: number
}) {
  return (
    <span className="faces" aria-label={ids.map(name).join(', ')}>
      {ids.slice(0, max).map((id) => (
        <Avatar key={id} id={id} name={name(id)} />
      ))}
      {ids.length > max && <span className="avatar rest">+{ids.length - max}</span>}
    </span>
  )
}

type EditorProps = {
  item?: Item
  deleting?: boolean
  cats: string[]
  items: Item[]
  busy: boolean
  close: () => void
  submit: (cmd: Command) => Promise<boolean>
  signIn?: (credential: string) => void
  initial: string
}
export function Editor({
  item,
  deleting = false,
  cats,
  items,
  busy,
  close,
  submit,
  initial,
  signIn,
}: EditorProps) {
  const [name, setName] = useState(item?.name || '')
  const [category, setCategory] = useState(item?.category || initial || 'Jantar')
  const [extra, setExtra] = useState('')
  const [quantity, setQuantity] = useState(item?.quantity || '')
  const [wants, setWants] = useState(false)
  const [brings, setBrings] = useState(false)
  const [showQuantity, setShowQuantity] = useState(!!item?.quantity)
  const [confirm, setConfirm] = useState(deleting)
  const choices = suggestions(items, category, name).filter((i) => norm(i.name) !== norm(name))
  const duplicate = items.some(
    (i) => i.id !== item?.id && norm(i.name) === norm(name.replace(/\s+/g, ' ')),
  )
  const chosen = category || extra.trim()
  const fields = {
    name: name.trim(),
    quantity: quantity.trim(),
    category: cats.find((c) => norm(c) === norm(chosen)) || chosen,
  }
  return (
    <Modal title={confirm ? 'Eliminar artigo?' : item ? 'Editar artigo' : 'Novo artigo'} close={close}>
      {confirm && item ? (
        <>
          <p>«{item.name}» e as escolhas associadas vão desaparecer para todos.</p>
          <div className="actions">
            <button
              className="secondary"
              disabled={busy}
              onClick={() => (deleting ? close() : setConfirm(false))}
            >
              Cancelar
            </button>
            <button
              className="primary danger"
              disabled={busy}
              onClick={() => submit({ op: 'delete', id: item.id })}
            >
              Eliminar
            </button>
          </div>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!busy && !signIn && !duplicate && fields.name && fields.category)
              void submit(
                item ? { op: 'edit', id: item.id, ...fields } : { op: 'add', ...fields, wants, brings },
              )
          }}
        >
          <label className="field">
            Nome
            <input
              required
              aria-label="Nome do artigo"
              placeholder="Pão de alho"
              maxLength={70}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          {duplicate && <p className="error">Já está na lista.</p>}
          <label className="field">
            Categoria
            <span className="select">
              <select
                aria-label="Categoria"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {cats.map((c) => (
                  <option key={c}>{c}</option>
                ))}
                <option value="">+ Nova categoria</option>
              </select>
              <ChevronDown size={18} />
            </span>
          </label>
          {!category && (
            <label className="field">
              Nova categoria
              <input
                required
                maxLength={28}
                placeholder="Ex. Decoração"
                value={extra}
                onChange={(e) => setExtra(e.target.value)}
              />
            </label>
          )}
          {!item && !!choices.length && (
            <div className="suggestions">
              <small>Sugestões</small>
              <div>
                {choices.map((idea) => (
                  <button
                    type="button"
                    className="chip"
                    key={idea.name}
                    onClick={() => {
                      setName(idea.name)
                      setCategory(idea.category)
                    }}
                    aria-pressed={name === idea.name && category === idea.category}
                  >
                    <img src={picture(idea)} width="22" height="22" alt="" />
                    {idea.name}
                  </button>
                ))}
              </div>
            </div>
          )}
          {showQuantity ? (
            <label className="field">
              Quantidade
              <input
                maxLength={40}
                autoFocus={!item?.quantity}
                placeholder="2 caixas"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </label>
          ) : (
            <button className="link quantity-link" type="button" onClick={() => setShowQuantity(true)}>
              <Plus size={16} />
              Quantidade
            </button>
          )}
          {!item && (
            <div className="form-checks">
              <Choice label="Quero" kind="wants" checked={wants} change={setWants} text="Quero" />
              <Choice label="Levo" kind="brings" checked={brings} change={setBrings} text="Levo" />
            </div>
          )}
          {signIn ? (
            <div className="enter-draft">
              <p className="small">Entra para adicionar.</p>
              {busy ? 'A entrar…' : <Google onEnter={signIn} />}
            </div>
          ) : (
            <div className="actions">
              {item && (
                <button
                  type="button"
                  className="subtle red"
                  disabled={busy}
                  onClick={() => setConfirm(true)}
                >
                  <Trash2 size={18} />
                  Eliminar
                </button>
              )}

              <button
                className="primary"
                disabled={busy || !fields.name || !fields.category || duplicate}
              >
                {item ? (
                  'Guardar'
                ) : (
                  <>
                    <Plus size={18} />
                    Adicionar
                  </>
                )}
              </button>
            </div>
          )}
        </form>
      )}
    </Modal>
  )
}
