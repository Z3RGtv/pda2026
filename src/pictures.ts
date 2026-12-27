import pic0 from '@lobehub/fluent-emoji-3d/assets/1f355.webp'
import pic1 from '@lobehub/fluent-emoji-3d/assets/1f9c0.webp'
import pic2 from '@lobehub/fluent-emoji-3d/assets/1f37e.webp'
import pic3 from '@lobehub/fluent-emoji-3d/assets/1f3b2.webp'
import pic4 from '@lobehub/fluent-emoji-3d/assets/1f50a.webp'
import pic5 from '@lobehub/fluent-emoji-3d/assets/1f370.webp'
import pic6 from '@lobehub/fluent-emoji-3d/assets/1f9ca.webp'
import pic7 from '@lobehub/fluent-emoji-3d/assets/1f35f.webp'
import pic8 from '@lobehub/fluent-emoji-3d/assets/1f4a7.webp'
import pic9 from '@lobehub/fluent-emoji-3d/assets/1f347.webp'
import pic10 from '@lobehub/fluent-emoji-3d/assets/1f964.webp'
import pic11 from '@lobehub/fluent-emoji-3d/assets/1f0cf.webp'
import pic12 from '@lobehub/fluent-emoji-3d/assets/1f37d-fe0f.webp'
import pic13 from '@lobehub/fluent-emoji-3d/assets/1f969.webp'
import pic14 from '@lobehub/fluent-emoji-3d/assets/1f382.webp'
import pic15 from '@lobehub/fluent-emoji-3d/assets/1f96a.webp'
import pic16 from '@lobehub/fluent-emoji-3d/assets/1f37b.webp'
import pic17 from '@lobehub/fluent-emoji-3d/assets/1f381.webp'
import pic18 from '@lobehub/fluent-emoji-3d/assets/1f389.webp'
import pic19 from '@lobehub/fluent-emoji-3d/assets/1f3ae.webp'
import pic20 from '@lobehub/fluent-emoji-3d/assets/1f4e6.webp'
import pic21 from '@lobehub/fluent-emoji-3d/assets/1f957.webp'
import pic22 from '@lobehub/fluent-emoji-3d/assets/1f377.webp'
import pic23 from '@lobehub/fluent-emoji-3d/assets/1f354.webp'
import pic24 from '@lobehub/fluent-emoji-3d/assets/1f36a.webp'
import pic25 from '@lobehub/fluent-emoji-3d/assets/1f379.webp'
import pic26 from '@lobehub/fluent-emoji-3d/assets/1f35d.webp'
import pic27 from '@lobehub/fluent-emoji-3d/assets/1f950.webp'
import pic28 from '@lobehub/fluent-emoji-3d/assets/1f9c1.webp'
import pic29 from '@lobehub/fluent-emoji-3d/assets/1f968.webp'
import { norm, type Item } from './model'
const byCategory: Record<string, string> = {
  Jantar: pic12,
  Petiscos: pic29,
  Bebidas: pic25,
  Sobremesas: pic28,
  Diversão: pic19,
  Material: pic20,
}
const named: [RegExp, string][] = [
  [/pizz/, pic0],
  [/queijo|tabua/, pic1],
  [/espumante|champan|sidra/, pic2],
  [/tabuleiro|dad[oa]s|jogo/, pic3],
  [/coluna|altifalante|som|musica/, pic4],
  [/bolo|tarte/, pic5],
  [/gelo/, pic6],
  [/batata/, pic7],
  [/agua/, pic8],
  [/passas|uvas/, pic9],
  [/copo|sumo|cola|refrigerante/, pic10],
  [/cartas|^uno$/, pic11],
  [/bife|carne|picanha/, pic13],
  [/sandes|sanduiche/, pic15],
  [/cerveja|imperial/, pic16],
  [/presente|prenda/, pic17],
  [/salada/, pic21],
  [/vinho/, pic22],
  [/hamburg/, pic23],
  [/bolacha/, pic24],
  [/massa|esparguete/, pic26],
  [/pao|croissant/, pic27],
  [/cocktail|gin\b/, pic25],
]
export function picture(i: Pick<Item, 'category' | 'name'>) {
  return (
    named.find(([re]) => re.test(norm(i.name)))?.[1] ??
    (Object.hasOwn(byCategory, i.category) ? byCategory[i.category] : pic18)
  )
}
