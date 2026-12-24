import './relations.css';

const photos = import.meta.glob('./map-*.{jpg,png}', {eager:true, import:'default'});
const people = {
  zhora:['Жора','Лидер команды'],
  vanya:['Ваня','Друг Жоры'],
  karpuha:['Карпуха','Ищет предателя'],
  svyat:['Святослав','В плену у людей Дона'],
  pasha:['Паша','Погиб в первой серии'],
  saboteur:['Саботёр','В команде Жоры'],
  don:['Дон Потник','Глава семьи'],
  tuz:['Туз','Лёха, правая рука Дона'],
  chesha:['Чеша','Охрана Дона'],
  cheren:['Черен','Охрана Дона'],
  fedor:['Фёдор','Человек Дона'],
  baryga:['Барыга','Он же Наркоман, помощник Туза'],
  himik:['Химик','Создаёт препараты'],
  rus:['Русплит','Имя и портрет требуют уточнения'],
  jordan:['Джорданио Бахулиус','Старый знакомый Дона'],
  sergey:['Серёга Авиаторы','Водитель Джорданио'],
  crypto:['Крипто','Финансы и криптовалюта']
};
const groups = [
  ['Команда Жоры',['zhora','vanya','karpuha','svyat','pasha','saboteur']],
  ['Сторона Джорданио',['jordan','sergey','crypto']],
  ['Семья Потника и её окружение',['don','tuz','chesha','cheren','fedor','baryga','himik','rus']]
];
const overview = [
  ['zhora','don','Жора хочет отомстить Дону за гибель Паши.'],
  ['zhora','jordan','Жора подозревает, что Джорданио ведёт свою игру.'],
  ['don','jordan','Давние знакомые. Дон опасается возвращения Джорданио.'],
  ['tuz','jordan','Туз собирается встретиться с Джорданио.'],
  ['jordan','crypto','Крипто на стороне Джорданио. Его сфера — финансы и криптовалюта.']
];
const edges = [...overview,
  ['zhora','pasha','С Паши потребовали миллион долларов. Жора вступился за друга.'],
  ['zhora','svyat','Святослав дважды спас Жору и попал в плен.'],
  ['zhora','karpuha','Карпуха предупредил Жору о возможном предателе.'],
  ['zhora','vanya','Старые друзья. Жора на мгновение заподозрил Ваню.'],
  ['zhora','saboteur','Жора включил Саботёра в список своей команды.'],
  ['vanya','karpuha','Карпуха уверен, что Ваня не предаст своих.'],
  ['karpuha','svyat','Карпуха взял на себя поиски Святослава.'],
  ['don','pasha','Семья Потника потребовала с Паши деньги за пропавшую партию.'],
  ['don','svyat','Святослав перешёл на сторону Жоры. Его схватили люди Дона.'],
  ['don','tuz','Дон поручил Тузу поднять старые связи.'],
  ['don','chesha','Чеша объясняет Дону, как сорвалась казнь Жоры.'],
  ['don','cheren','Черен предлагает боссу отдохнуть.'],
  ['don','fedor','Фёдор служит в группировке Потника.'],
  ['don','himik','Дон пробует препарат Химика и теряет контроль.'],
  ['don','rus','Дон требует объяснить, куда пропал Русплит.'],
  ['tuz','baryga','Барыга становится помощником Туза.'],
  ['tuz','fedor','За карточным столом Туз отчитывает Фёдора.'],
  ['svyat','baryga','Святослав приводит Барыгу к Дону.'],
  ['himik','baryga','Барыга просит у Химика такой же препарат, как у Дона.'],
  ['jordan','sergey','Серёга Авиаторы привозит Джорданио в город на красном джипе.']
];

function face(id) {
  const src = photos['./map-'+id+'.jpg'] || photos['./map-'+id+'.png'];
  if (id==="baryga") return `<span class="rm-face hood-portrait"><img src="${src}" alt=""></span>`;
  return src ? `<img class="rm-face rm-${id}" src="${src}" alt="">`
    : '<span class="rm-face rm-letter" aria-hidden="true">К</span>';
}
function tile(id) {
  return `<button type="button" class="rm-tile" data-person="${id}" aria-pressed="false">${face(id)}<span>${people[id][0]}</span></button>`;
}
export function mapPage() {
  return `<div class="rm-layout"><div class="rm-cast">${groups.map(([name,ids])=>
    `<section><h2>${name}</h2><div class="rm-grid">${ids.map(tile).join('')}</div></section>`
  ).join('')}</div><section class="rm-panel">
    <div class="rm-top"><h2>Связи героев</h2><button type="button" data-person="">Общая схема</button></div>
    <div class="rm-story" aria-live="polite"></div></section></div>`;
}
function small(id) {
  return `<button type="button" class="rm-jump" data-person="${id}" aria-label="Связи героя — ${people[id][0]}">${face(id)}</button>`;
}
function renderStory(id) {
  if (!id) return overview.map(([a,b,label])=>
    `<div class="rm-link"><div class="rm-pair">${small(a)}${small(b)}</div><div><b>${people[a][0]} · ${people[b][0]}</b><p>${label}</p></div></div>`
  ).join('');
  const links = edges.filter(([a,b])=>a===id || b===id).map(([a,b,label])=>{
    const other = a===id ? b : a;
    return `<button class="rm-link" type="button" data-person="${other}">${face(other)}<span><b>${people[other][0]}</b><span class="rm-caption">${label}</span></span></button>`;
  });
  return `<div class="rm-current">${face(id)}<div><h3>${people[id][0]}</h3><p>${people[id][1]}</p></div></div><div class="rm-tree">${links.join('')}</div>`;
}
export function wireMap() {
  const root = document.querySelector('.rm-layout');
  const panel = root.querySelector('.rm-panel');
  const story = root.querySelector('.rm-story');
  function select(id) {
    for (const tile of root.querySelectorAll('.rm-tile')) tile.setAttribute('aria-pressed',String(tile.dataset.person===id));
    root.querySelector('.rm-top button').hidden = !id;
    story.innerHTML = renderStory(id);
  }
  root.addEventListener('click', event=>{
    const button = event.target.closest('button[data-person]');
    if (!button) return;
    const inPanel = panel.contains(button);
    const id = button.dataset.person;
    select(id);
    if (inPanel) {
      const target = id ? root.querySelector('.rm-top button') : story.querySelector('button');
      target.focus({preventScroll:true});
    }
    const rect = panel.getBoundingClientRect();
    if (rect.top<0 || rect.top+Math.min(rect.height,340)>window.innerHeight) panel.scrollIntoView({block:'start'});
  });
  select('');
}
